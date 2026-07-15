"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Match, Prediction } from "@/lib/types";
import { calculatePoints, isKnockout, isLocked, resultNote } from "@/lib/scoring";

const HUES = [204, 214, 38, 18, 150, 194];

function hashHue(label: string) {
  let hash = 0;
  for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  return HUES[hash % HUES.length];
}

function badge(label: string) {
  return label
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 2)
    .toUpperCase();
}

function formatKickoff(iso: string) {
  const date = new Date(iso);
  return date.toLocaleDateString("es-UY", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }) + " · " + date.toLocaleTimeString("es-UY", { hour: "2-digit", minute: "2-digit" });
}

export default function MatchTicket({
  match,
  prediction,
}: {
  match: Match;
  prediction: Prediction | null;
}) {
  const homeLabel = match.home_team?.label ?? match.home_placeholder ?? "Por definir";
  const awayLabel = match.away_team?.label ?? match.away_placeholder ?? "Por definir";
  const knockout = isKnockout(match.phase);
  const locked = isLocked(match);

  const [homeGoals, setHomeGoals] = useState(prediction?.home_goals ?? 0);
  const [awayGoals, setAwayGoals] = useState(prediction?.away_goals ?? 0);
  const [tiebreak, setTiebreak] = useState<string | null>(prediction?.tiebreak_winner_team_id ?? null);
  const [confirmed, setConfirmed] = useState(Boolean(prediction?.confirmed_at));
  const [editing, setEditing] = useState(!prediction?.confirmed_at);
  const [saving, setSaving] = useState(false);

  const tied = homeGoals === awayGoals;
  const showTiebreak = knockout && tied && editing;

  const breakdown = useMemo(() => {
    if (match.status !== "finished" || !prediction) return null;
    return calculatePoints(prediction.home_goals, prediction.away_goals, match);
  }, [match, prediction]);

  async function handleConfirm() {
    if (!editing) {
      setEditing(true);
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("predictions").upsert(
      {
        user_id: user.id,
        match_id: match.id,
        home_goals: homeGoals,
        away_goals: awayGoals,
        tiebreak_winner_team_id: tied && knockout ? tiebreak : null,
        confirmed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,match_id" }
    );

    setSaving(false);
    setConfirmed(true);
    setEditing(false);
  }

  const homeHue = hashHue(match.home_team_id ?? homeLabel);
  const awayHue = hashHue(match.away_team_id ?? awayLabel);

  return (
    <article className="flex flex-col gap-3.5 rounded-md border border-border border-l-[3px] bg-surface p-4 shadow-sm transition hover:-translate-y-px hover:shadow-md"
      style={{ borderLeftColor: match.status === "finished" ? "#3f8a53" : "#a9dbf5" }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-ink-300">
          {match.group_name ? `Grupo ${match.group_name}` : match.bracket_slot?.toUpperCase()}
        </span>
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[0.6875rem] font-bold text-ink-500">
          {match.status === "finished" ? "Finalizado" : formatKickoff(match.kickoff_at)}
        </span>
      </div>

      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1">
          <span
            className="flex h-7 w-7 flex-none items-center justify-center rounded-lg font-display text-xs text-white"
            style={{ background: `hsl(${homeHue} 42% 39%)` }}
          >
            {badge(homeLabel)}
          </span>
          <span className="flex-1 text-[0.9rem] font-semibold text-ink-700">{homeLabel}</span>
          {match.status === "finished" && (
            <span className="font-display text-lg tabular-nums text-ink-900">{match.score_90_home}</span>
          )}
        </div>
        <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1">
          <span
            className="flex h-7 w-7 flex-none items-center justify-center rounded-lg font-display text-xs text-white"
            style={{ background: `hsl(${awayHue} 42% 39%)` }}
          >
            {badge(awayLabel)}
          </span>
          <span className="flex-1 text-[0.9rem] font-semibold text-ink-700">{awayLabel}</span>
          {match.status === "finished" && (
            <span className="font-display text-lg tabular-nums text-ink-900">{match.score_90_away}</span>
          )}
        </div>
      </div>

      <div className="ticket-divider" />

      {match.status === "finished" ? (
        <FinishedStub note={resultNote(match)} breakdown={breakdown} />
      ) : locked ? (
        <p className="rounded-sm bg-surface-2 px-2.5 py-2 text-center text-xs text-ink-500">
          {prediction ? (
            <>
              Tu pronóstico: <b className="tabular-nums text-ink-700">{homeGoals}–{awayGoals}</b> · se define al pitazo final
            </>
          ) : (
            "Ya arrancó — no llegaste a pronosticar este partido."
          )}
        </p>
      ) : (
        <>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={!editing}
              onClick={() => setHomeGoals((v) => (v + 1) % 10)}
              className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-b from-ink-700 to-ink-900 font-display text-3xl tabular-nums text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.35)] transition active:translate-y-px active:scale-[0.96] disabled:opacity-60"
              aria-label={`Goles ${homeLabel}, tocá para sumar`}
            >
              {homeGoals}
            </button>
            <span className="font-display text-xl text-ink-300">–</span>
            <button
              type="button"
              disabled={!editing}
              onClick={() => setAwayGoals((v) => (v + 1) % 10)}
              className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-b from-ink-700 to-ink-900 font-display text-3xl tabular-nums text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.35)] transition active:translate-y-px active:scale-[0.96] disabled:opacity-60"
              aria-label={`Goles ${awayLabel}, tocá para sumar`}
            >
              {awayGoals}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setHomeGoals(0);
                  setAwayGoals(0);
                }}
                aria-label="Reiniciar predicción"
                title="Reiniciar"
                className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-border text-ink-300 hover:border-sky-300 hover:text-sky-600"
              >
                ↺
              </button>
            )}
          </div>

          {showTiebreak && (
            <div className="flex flex-col gap-1.5 border-t border-dashed border-border pt-2.5">
              <span className="text-[0.6875rem] font-bold text-ink-500">Si empatan, ¿quién avanza?</span>
              <div className="flex gap-1.5">
                {[
                  { id: match.home_team_id, label: homeLabel },
                  { id: match.away_team_id, label: awayLabel },
                ].map((side) => (
                  <button
                    key={side.label}
                    type="button"
                    onClick={() => setTiebreak(side.id)}
                    className={`flex-1 rounded-sm border px-1.5 py-1.5 text-xs font-bold transition ${
                      tiebreak === side.id
                        ? "border-sky-500 bg-sky-500 text-white"
                        : "border-border bg-surface-2 text-ink-500 hover:border-sky-300"
                    }`}
                  >
                    {side.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            disabled={saving}
            className={`flex w-full items-center justify-center gap-1.5 rounded-md py-2.5 text-[0.8125rem] font-bold text-white transition ${
              confirmed && !editing ? "bg-grass-600 hover:bg-grass-500" : "bg-sky-500 hover:bg-sky-600"
            } disabled:opacity-60`}
          >
            {confirmed && !editing ? (
              <>
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                  <path d="M3.5 8.5 6.5 11.5 12.5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Confirmado — tocá para editar
              </>
            ) : saving ? (
              "Guardando…"
            ) : (
              "Confirmar pronóstico"
            )}
          </button>
        </>
      )}
    </article>
  );
}

function FinishedStub({
  note,
  breakdown,
}: {
  note: string | null;
  breakdown: { homeGoalCorrect: boolean; awayGoalCorrect: boolean; resultCorrect: boolean; total: number } | null;
}) {
  const [open, setOpen] = useState(false);
  if (!breakdown) return note ? <p className="text-xs text-ink-500">{note}</p> : null;

  return (
    <div className="flex justify-center">
      <div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 pl-3.5 font-display text-lg ${
            breakdown.total === 5 ? "border-transparent bg-sol-bg text-sol-600" : "border-border bg-surface-2 text-sky-600"
          }`}
        >
          +{breakdown.total}
          <span className="font-body text-[0.6875rem] font-semibold text-ink-300">/5</span>
          <svg
            viewBox="0 0 12 8"
            className={`ml-0.5 h-2.5 w-2.5 text-ink-300 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          >
            <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className={`overflow-hidden transition-[max-height] duration-300 ${open ? "mt-2.5 max-h-60" : "max-h-0"}`}>
          <div className="flex flex-col gap-2">
            {note && <p className="rounded-sm bg-surface-2 px-2.5 py-2 text-xs leading-relaxed text-ink-500">{note}</p>}
            <div className="flex flex-wrap items-center gap-1.5">
              <Pill ok={breakdown.homeGoalCorrect} label="Gol local" />
              <Pill ok={breakdown.awayGoalCorrect} label="Gol visitante" />
              <Pill ok={breakdown.resultCorrect} label="Resultado" points={3} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Pill({ ok, label, points = 1 }: { ok: boolean; label: string; points?: number }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.6875rem] font-bold ${
        ok ? "bg-grass-bg text-grass-600" : "bg-surface-2 text-ink-300"
      }`}
    >
      {ok ? "✓" : "✗"} {label} +{ok ? points : 0}
    </span>
  );
}
