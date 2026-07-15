import type { Match } from "./types";

export interface PointsBreakdown {
  homeGoalCorrect: boolean;
  awayGoalCorrect: boolean;
  resultCorrect: boolean;
  total: number;
}

/**
 * Mirrors the `calculate_points` Postgres function so finished-match cards
 * can show a breakdown without a round trip. The stored `points_awarded`
 * on the prediction row (set by the DB trigger) stays the source of truth.
 */
export function calculatePoints(
  predictedHome: number,
  predictedAway: number,
  match: Pick<Match, "score_90_home" | "score_90_away" | "winner_team_id" | "home_team_id" | "away_team_id">
): PointsBreakdown {
  const homeGoalCorrect = predictedHome === match.score_90_home;
  const awayGoalCorrect = predictedAway === match.score_90_away;

  let predictedWinnerId: string | null;
  if (predictedHome > predictedAway) predictedWinnerId = match.home_team_id;
  else if (predictedAway > predictedHome) predictedWinnerId = match.away_team_id;
  else predictedWinnerId = null;

  const resultCorrect = predictedWinnerId === match.winner_team_id;

  const total = (homeGoalCorrect ? 1 : 0) + (awayGoalCorrect ? 1 : 0) + (resultCorrect ? 3 : 0);

  return { homeGoalCorrect, awayGoalCorrect, resultCorrect, total };
}

/** True once a match's kickoff has passed and predictions should lock. */
export function isLocked(match: Pick<Match, "kickoff_at" | "status">): boolean {
  return match.status !== "scheduled" || new Date(match.kickoff_at).getTime() <= Date.now();
}

/** A draw is only ever a valid final result in the group stage. */
export function isKnockout(phase: Match["phase"]): boolean {
  return phase !== "group";
}

export function resultNote(match: Match): string | null {
  if (match.status !== "finished") return null;
  if (match.decided_by === "penalties") {
    return `${match.score_90_home}–${match.score_90_away} tras el alargue → definido por penales, ${match.pens_home}–${match.pens_away}.`;
  }
  if (match.decided_by === "extra_time") {
    return `${match.score_90_home}–${match.score_90_away} en los 90' → ${match.score_et_home}–${match.score_et_away} en el alargue.`;
  }
  if (isKnockout(match.phase)) {
    return `Definido en los 90 minutos, ${match.score_90_home}–${match.score_90_away}.`;
  }
  if (match.score_90_home === match.score_90_away) {
    return "Empate en los 90'. En fase de grupos el empate es un resultado final válido — no hay alargue.";
  }
  return null;
}
