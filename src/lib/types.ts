export type MatchPhase = "group" | "quarterfinal" | "semifinal" | "third_place" | "final";
export type MatchStatus = "scheduled" | "live" | "finished";
export type DecidedBy = "regulation" | "extra_time" | "penalties";

export interface Team {
  id: string;
  label: string;
  short_code: string;
}

export interface Match {
  id: string;
  phase: MatchPhase;
  group_name: string | null;
  matchday: number | null;
  bracket_slot: string | null;
  home_team_id: string | null;
  away_team_id: string | null;
  home_placeholder: string | null;
  away_placeholder: string | null;
  kickoff_at: string;
  status: MatchStatus;
  score_90_home: number | null;
  score_90_away: number | null;
  score_et_home: number | null;
  score_et_away: number | null;
  pens_home: number | null;
  pens_away: number | null;
  decided_by: DecidedBy | null;
  winner_team_id: string | null;
  home_team?: Team | null;
  away_team?: Team | null;
}

export interface Prediction {
  id: string;
  user_id: string;
  match_id: string;
  home_goals: number;
  away_goals: number;
  tiebreak_winner_team_id: string | null;
  confirmed_at: string | null;
  points_awarded: number | null;
}

export interface Profile {
  id: string;
  display_name: string;
  avatar_color: string;
}

export interface LeaderboardRow {
  user_id: string;
  display_name: string;
  avatar_color: string;
  total_points: number;
}

export interface PencaGroup {
  id: string;
  name: string;
  invite_slug: string;
  owner_id: string;
}
