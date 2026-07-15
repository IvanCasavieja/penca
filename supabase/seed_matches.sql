-- Penca — Copa América
-- Placeholder fixture list: 4 groups of 4 (round robin, 3 matchdays each) +
-- quarterfinals, semifinals, third place and the final. Run after schema.sql.
-- Swap kickoff_at / team ids for the real fixture list once CONMEBOL confirms it.

-- ─────────────────────────────────────────────────────────────
-- Fase de grupos — 24 partidos
-- ─────────────────────────────────────────────────────────────
do $$
declare
  g record;
  groups jsonb := '[
    {"name":"A","teams":[1,2,3,4]},
    {"name":"B","teams":[5,6,7,8]},
    {"name":"C","teams":[9,10,11,12]},
    {"name":"D","teams":[13,14,15,16]}
  ]';
  t int[];
  pairs int[][] := array[
    array[0,1], array[2,3],   -- matchday 1: 1v2, 3v4
    array[0,2], array[1,3],   -- matchday 2: 1v3, 2v4
    array[0,3], array[1,2]    -- matchday 3: 1v4, 2v3
  ];
  md int;
  base_date timestamptz := now() + interval '60 days';
  match_offset int := 0;
begin
  for g in select * from jsonb_array_elements(groups)
  loop
    t := array(select jsonb_array_elements_text(g.value -> 'teams')::int);
    for md in 1..3 loop
      insert into matches (phase, group_name, matchday, home_team_id, away_team_id, kickoff_at)
      select
        'group',
        g.value ->> 'name',
        md,
        (select id from teams where short_code = 'E' || t[pairs[(md - 1) * 2 + 1][1] + 1]),
        (select id from teams where short_code = 'E' || t[pairs[(md - 1) * 2 + 1][2] + 1]),
        base_date + (match_offset || ' hours')::interval;
      match_offset := match_offset + 3;

      insert into matches (phase, group_name, matchday, home_team_id, away_team_id, kickoff_at)
      select
        'group',
        g.value ->> 'name',
        md,
        (select id from teams where short_code = 'E' || t[pairs[(md - 1) * 2 + 2][1] + 1]),
        (select id from teams where short_code = 'E' || t[pairs[(md - 1) * 2 + 2][2] + 1]),
        base_date + (match_offset || ' hours')::interval;
      match_offset := match_offset + 3;
    end loop;
    match_offset := match_offset + 18; -- a day of rest between groups' matchdays
  end loop;
end $$;

-- ─────────────────────────────────────────────────────────────
-- Eliminación directa — 8 partidos, sin equipos reales todavía
-- ─────────────────────────────────────────────────────────────
insert into matches (phase, bracket_slot, home_placeholder, away_placeholder, kickoff_at)
values
  ('quarterfinal', 'cuartos-1', '1.º Grupo A', '2.º Grupo B', now() + interval '80 days'),
  ('quarterfinal', 'cuartos-2', '1.º Grupo C', '2.º Grupo D', now() + interval '80 days 3 hours'),
  ('quarterfinal', 'cuartos-3', '1.º Grupo B', '2.º Grupo A', now() + interval '81 days'),
  ('quarterfinal', 'cuartos-4', '1.º Grupo D', '2.º Grupo C', now() + interval '81 days 3 hours'),
  ('semifinal',    'semi-1',    'Ganador Cuartos 1', 'Ganador Cuartos 2', now() + interval '85 days'),
  ('semifinal',    'semi-2',    'Ganador Cuartos 3', 'Ganador Cuartos 4', now() + interval '85 days 3 hours'),
  ('third_place',  'tercero',   'Perdedor Semi 1', 'Perdedor Semi 2', now() + interval '88 days'),
  ('final',        'final',     'Ganador Semi 1', 'Ganador Semi 2', now() + interval '89 days');
