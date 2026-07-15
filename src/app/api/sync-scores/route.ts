import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Match } from "@/lib/types";

// API-Football fixture status codes: https://www.api-football.com/documentation-v3#tag/Fixtures/operation/get-fixtures
const LIVE_CODES = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE"]);
const FINISHED_CODES = new Set(["FT", "AET", "PEN"]);

interface ApiFootballFixture {
  fixture: { id: number; status: { short: string } };
  score: {
    fulltime: { home: number | null; away: number | null };
    extratime: { home: number | null; away: number | null };
    penalty: { home: number | null; away: number | null };
  };
  teams: {
    home: { winner: boolean | null };
    away: { winner: boolean | null };
  };
}

/**
 * Pulls the current state of every match we've mapped to a real API-Football
 * fixture and writes it to `matches`. The Postgres trigger on that table takes
 * it from there and grades everyone's predictions.
 *
 * Call this on a schedule (see vercel.json, or point an external cron at it —
 * README explains both) with:
 *   Authorization: Bearer <SYNC_SCORES_SECRET>
 */
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  // Vercel Cron auto-sends `Authorization: Bearer $CRON_SECRET` when that env var is set —
  // SYNC_SCORES_SECRET covers pinging this from anywhere else (Render, GitHub Actions, cron-job.org).
  const validAuth =
    (process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) ||
    (process.env.SYNC_SCORES_SECRET && auth === `Bearer ${process.env.SYNC_SCORES_SECRET}`);
  if (!validAuth) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const apiKey = process.env.API_FOOTBALL_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "API_FOOTBALL_KEY is not set" }, { status: 500 });
  }

  const supabase = createAdminClient();

  const { data: matches, error } = await supabase
    .from("matches")
    .select("*")
    .not("external_fixture_id", "is", null)
    .neq("status", "finished");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const pending = (matches ?? []) as Match[];
  if (pending.length === 0) {
    return NextResponse.json({ checked: 0, updated: 0, note: "no matches mapped to a fixture id yet" });
  }

  let updated = 0;
  const errors: string[] = [];

  for (const match of pending) {
    try {
      const res = await fetch(
        `https://v3.football.api-sports.io/fixtures?id=${match.external_fixture_id}`,
        { headers: { "x-apisports-key": apiKey }, cache: "no-store" }
      );
      const json = await res.json();
      const fixture: ApiFootballFixture | undefined = json?.response?.[0];
      if (!fixture) continue;

      const statusCode = fixture.fixture.status.short;
      const patch: Record<string, unknown> = {};

      if (LIVE_CODES.has(statusCode)) {
        patch.status = "live";
      } else if (FINISHED_CODES.has(statusCode)) {
        patch.status = "finished";
        patch.score_90_home = fixture.score.fulltime.home;
        patch.score_90_away = fixture.score.fulltime.away;

        if (statusCode === "PEN") {
          patch.decided_by = "penalties";
          patch.score_et_home = fixture.score.extratime.home;
          patch.score_et_away = fixture.score.extratime.away;
          patch.pens_home = fixture.score.penalty.home;
          patch.pens_away = fixture.score.penalty.away;
        } else if (statusCode === "AET") {
          patch.decided_by = "extra_time";
          patch.score_et_home = fixture.score.extratime.home;
          patch.score_et_away = fixture.score.extratime.away;
        } else {
          patch.decided_by = "regulation";
        }

        if (fixture.teams.home.winner === true) {
          patch.winner_team_id = match.home_team_id;
        } else if (fixture.teams.away.winner === true) {
          patch.winner_team_id = match.away_team_id;
        } else {
          patch.winner_team_id = null; // group-stage draw
        }
      } else {
        continue; // still not started, nothing to update
      }

      const { error: updateError } = await supabase.from("matches").update(patch).eq("id", match.id);
      if (updateError) {
        errors.push(`${match.id}: ${updateError.message}`);
      } else {
        updated += 1;
      }
    } catch (err) {
      errors.push(`${match.id}: ${err instanceof Error ? err.message : "unknown error"}`);
    }
  }

  return NextResponse.json({ checked: pending.length, updated, errors });
}
