-- Penca — Copa América
-- Run this once in the Supabase SQL editor (or via `supabase db push`) on a fresh project.

create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────────────────────
-- profiles — one row per logged-in person (fake Tienda Inglesa login today,
-- real Tienda Inglesa OAuth later; same table either way).
-- ─────────────────────────────────────────────────────────────
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  avatar_color text not null default '#1f7fc4',
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "profiles are readable by any signed-in user"
  on profiles for select
  to authenticated
  using (true);

create policy "a user can insert their own profile"
  on profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "a user can update their own profile"
  on profiles for update
  to authenticated
  using (auth.uid() = id);

-- ─────────────────────────────────────────────────────────────
-- teams — placeholders until CONMEBOL confirms the real bracket.
-- ─────────────────────────────────────────────────────────────
create table teams (
  id uuid primary key default gen_random_uuid(),
  label text not null,          -- "Equipo 1" today, "Uruguay" once real teams are seeded
  short_code text not null,     -- "E1" today, "URU" later — used for the badge
  created_at timestamptz not null default now()
);

alter table teams enable row level security;

create policy "teams are public"
  on teams for select
  to authenticated
  using (true);

-- ─────────────────────────────────────────────────────────────
-- matches — every fixture in the tournament.
-- Knockout rows can reference teams directly once known, or fall back to a
-- human-readable placeholder ("1.º Grupo A", "Ganador Cuartos 1") until then.
-- ─────────────────────────────────────────────────────────────
create type match_phase as enum ('group', 'quarterfinal', 'semifinal', 'third_place', 'final');
create type match_status as enum ('scheduled', 'live', 'finished');
create type decided_by as enum ('regulation', 'extra_time', 'penalties');

create table matches (
  id uuid primary key default gen_random_uuid(),
  phase match_phase not null,
  group_name text,                 -- 'A' | 'B' | 'C' | 'D', only set when phase = 'group'
  matchday int,                    -- 1, 2, 3 — only set when phase = 'group'
  bracket_slot text,               -- 'cuartos-1' | 'semi-2' | 'final' ... used to draw the bracket

  home_team_id uuid references teams (id),
  away_team_id uuid references teams (id),
  home_placeholder text,           -- shown instead of a team name until home_team_id is set
  away_placeholder text,

  -- API-Football fixture id. Null until the real draw happens and fixtures exist to map to —
  -- the sync job skips any match where this is null.
  external_fixture_id text unique,

  kickoff_at timestamptz not null,
  status match_status not null default 'scheduled',

  -- the 90-minute score is what goal-for-goal points are graded against, always
  score_90_home int,
  score_90_away int,
  -- only populated for knockout matches that needed extra time / penalties
  score_et_home int,
  score_et_away int,
  pens_home int,
  pens_away int,
  decided_by decided_by,
  -- final winner of the match, accounting for 90' / alargue / penales — null means a draw
  -- (only ever null when phase = 'group')
  winner_team_id uuid references teams (id),

  created_at timestamptz not null default now()
);

alter table matches enable row level security;

create policy "matches are public"
  on matches for select
  to authenticated
  using (true);

-- writes to matches only happen from the score-sync job / an admin, both of
-- which use the service-role key and so bypass RLS entirely — no write policy needed.

-- ─────────────────────────────────────────────────────────────
-- predictions — one per (user, match). Locked once the match kicks off.
-- ─────────────────────────────────────────────────────────────
create table predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  match_id uuid not null references matches (id) on delete cascade,
  home_goals int not null default 0 check (home_goals between 0 and 9),
  away_goals int not null default 0 check (away_goals between 0 and 9),
  -- only meaningful for knockout matches where home_goals = away_goals:
  -- which side the user thinks advances despite the tied scoreline
  tiebreak_winner_team_id uuid references teams (id),
  confirmed_at timestamptz,
  points_awarded int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, match_id)
);

alter table predictions enable row level security;

create policy "a user can read their own predictions"
  on predictions for select
  to authenticated
  using (auth.uid() = user_id);

create policy "a user can insert their own predictions"
  on predictions for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "a user can update their own unlocked predictions"
  on predictions for update
  to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1 from matches
      where matches.id = predictions.match_id
        and matches.status = 'scheduled'
    )
  );

-- ─────────────────────────────────────────────────────────────
-- groups — private pools of friends competing on the same points.
-- ─────────────────────────────────────────────────────────────
create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_slug text not null unique,
  owner_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table group_members (
  group_id uuid not null references groups (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

alter table groups enable row level security;
alter table group_members enable row level security;

create policy "a member can read their groups"
  on groups for select
  to authenticated
  using (
    exists (
      select 1 from group_members
      where group_members.group_id = groups.id
        and group_members.user_id = auth.uid()
    )
  );

create policy "any signed-in user can create a group"
  on groups for insert
  to authenticated
  with check (auth.uid() = owner_id);

create policy "a member can read their group's roster"
  on group_members for select
  to authenticated
  using (
    exists (
      select 1 from group_members gm
      where gm.group_id = group_members.group_id
        and gm.user_id = auth.uid()
    )
  );

create policy "a user can join a group themselves"
  on group_members for insert
  to authenticated
  with check (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────
-- scoring — +1 per team whose goals you got right, +3 for the correct
-- result, capped at 5 per match. Recalculated automatically whenever a
-- match is marked finished (or its result is corrected).
-- ─────────────────────────────────────────────────────────────
create or replace function calculate_points(
  pred_home int, pred_away int,
  actual_home int, actual_away int,
  actual_winner_team_id uuid, home_team_id uuid, away_team_id uuid
) returns int
language plpgsql immutable as $$
declare
  pts int := 0;
  pred_winner uuid;
begin
  if pred_home = actual_home then pts := pts + 1; end if;
  if pred_away = actual_away then pts := pts + 1; end if;

  if pred_home > pred_away then pred_winner := home_team_id;
  elsif pred_away > pred_home then pred_winner := away_team_id;
  else pred_winner := null;
  end if;

  if pred_winner is not distinct from actual_winner_team_id then
    pts := pts + 3;
  end if;

  return pts;
end;
$$;

create or replace function sync_match_predictions() returns trigger
language plpgsql as $$
begin
  if new.status = 'finished' then
    update predictions
    set points_awarded = calculate_points(
          home_goals, away_goals,
          new.score_90_home, new.score_90_away,
          new.winner_team_id, new.home_team_id, new.away_team_id
        ),
        updated_at = now()
    where match_id = new.id;
  end if;
  return new;
end;
$$;

create trigger trg_sync_match_predictions
  after update on matches
  for each row execute function sync_match_predictions();

-- ─────────────────────────────────────────────────────────────
-- leaderboard — total points per person across the whole tournament.
-- ─────────────────────────────────────────────────────────────
create view leaderboard as
select
  p.id as user_id,
  p.display_name,
  p.avatar_color,
  coalesce(sum(pr.points_awarded), 0)::int as total_points
from profiles p
left join predictions pr on pr.user_id = p.id and pr.points_awarded is not null
group by p.id, p.display_name, p.avatar_color
order by total_points desc;

-- ─────────────────────────────────────────────────────────────
-- seed data — 16 placeholder teams, 32 fixtures with placeholder matchups.
-- Swap the placeholders for real teams once CONMEBOL confirms the bracket.
-- ─────────────────────────────────────────────────────────────
insert into teams (label, short_code)
select 'Equipo ' || n, 'E' || n
from generate_series(1, 16) as n;
