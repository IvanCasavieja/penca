"use client";

import { useMemo, useState } from "react";
import type { Match, Prediction } from "@/lib/types";
import MatchTicket from "./match-ticket";

type Filter = "todos" | "grupos" | "bracket";

const PHASE_LABEL: Record<string, string> = {
  quarterfinal: "Cuartos de final",
  semifinal: "Semifinales",
  third_place: "Tercer puesto",
  final: "Final",
};

const PHASE_ORDER = ["quarterfinal", "semifinal", "third_place", "final"];

export default function PartidosView({
  matches,
  predictions,
}: {
  matches: Match[];
  predictions: Prediction[];
}) {
  const [filter, setFilter] = useState<Filter>("todos");
  const [showRules, setShowRules] = useState(false);

  const predictionByMatch = useMemo(() => {
    const map = new Map<string, Prediction>();
    predictions.forEach((p) => map.set(p.match_id, p));
    return map;
  }, [predictions]);

  const groupMatchdays = useMemo(() => {
    const byGroupAndDay = new Map<string, Match[]>();
    matches
      .filter((m) => m.phase === "group")
      .forEach((m) => {
        const key = `Jornada ${m.matchday}`;
        if (!byGroupAndDay.has(key)) byGroupAndDay.set(key, []);
        byGroupAndDay.get(key)!.push(m);
      });
    return Array.from(byGroupAndDay.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [matches]);

  const knockoutByPhase = useMemo(() => {
    const map = new Map<string, Match[]>();
    matches
      .filter((m) => m.phase !== "group")
      .forEach((m) => {
        if (!map.has(m.phase)) map.set(m.phase, []);
        map.get(m.phase)!.push(m);
      });
    return PHASE_ORDER.filter((p) => map.has(p)).map((p) => [p, map.get(p)!] as const);
  }, [matches]);

  return (
    <section>
      <div className="mb-5">
        <h1 className="font-display text-3xl tracking-wide">Partidos</h1>
        <p className="mt-1.5 max-w-[60ch] text-[0.9375rem] leading-relaxed text-ink-500">
          Los cruces todavía no están definidos — en cuanto CONMEBOL confirme los grupos, cada
          &quot;Equipo&quot; pasa a ser la selección real. Predecí el marcador antes de que
          arranque cada partido.
        </p>

        <button
          type="button"
          onClick={() => setShowRules((v) => !v)}
          aria-expanded={showRules}
          className="mt-4 flex w-full flex-wrap items-center gap-1.5 rounded-md border border-sky-100 bg-sky-50 px-3.5 py-2.5 text-left text-[0.8125rem] text-ink-700"
        >
          <svg viewBox="0 0 20 20" className="mr-0.5 h-[15px] w-[15px] flex-none text-sky-500" aria-hidden="true">
            <circle cx="10" cy="10" r="7.3" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M10 6.2 13 8.4l-1.1 3.6H8.1L7 8.4Z" fill="currentColor" />
          </svg>
          <span>
            <b className="text-sky-600">+1</b> por cada gol que aciertes de cada equipo
          </span>
          <span>·</span>
          <span>
            <b className="text-sky-600">+3</b> si acertás el resultado
          </span>
          <span>·</span>
          <span>
            hasta <b className="text-sky-600">5</b> puntos por partido
          </span>
          <svg
            viewBox="0 0 12 8"
            className={`ml-auto h-[11px] w-[11px] text-sky-500 transition-transform ${showRules ? "rotate-180" : ""}`}
            aria-hidden="true"
          >
            <path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className={`overflow-hidden transition-[max-height] duration-300 ${showRules ? "mt-2 max-h-64" : "max-h-0"}`}>
          <p className="rounded-md border border-border bg-surface p-4 text-[0.8125rem] leading-relaxed text-ink-700">
            <b className="text-ink-900">Cómo se resuelve cada partido:</b> en fase de grupos el
            empate es un resultado final válido — se juegan los 90 minutos y ahí termina, no hay
            alargue. En cuartos, semis, tercer puesto y final tiene que haber un ganador: si
            sigue empatado a los 90&apos;, se juega el alargue (30&apos; más); si persiste el
            empate, se define por penales. Sea en los 90&apos;, en el alargue o por penales, ese
            resultado final es el que cuenta para tu pronóstico.
          </p>
        </div>
      </div>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ["todos", "Todos"],
            ["grupos", "Fase de grupos"],
            ["bracket", "Eliminación directa"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`flex-none rounded-full border px-3.5 py-1.5 text-[0.8125rem] font-semibold transition ${
              filter === value
                ? "border-sky-500 bg-sky-500 text-white shadow-[0_4px_12px_-5px_rgba(31,127,196,0.65)]"
                : "border-border bg-surface text-ink-500 hover:border-sky-300 hover:text-ink-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {(filter === "todos" || filter === "grupos") &&
        groupMatchdays.map(([jornada, jornadaMatches]) => (
          <div key={jornada} className="mt-8">
            <div className="mb-3 flex items-center gap-2">
              <svg viewBox="0 0 16 16" className="h-3 w-3 flex-none text-sky-500" aria-hidden="true">
                <path d="M3 1v14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <path d="M3 2 12 4.6 3 7.2Z" fill="currentColor" />
              </svg>
              <h2 className="font-display text-[1.05rem] uppercase tracking-wide text-ink-700">
                Fase de grupos · {jornada}
              </h2>
              <span className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
            </div>
            <div className="grid grid-cols-1 gap-3.5 min-[560px]:grid-cols-2 min-[1360px]:grid-cols-4">
              {jornadaMatches
                .sort((a, b) => (a.group_name ?? "").localeCompare(b.group_name ?? ""))
                .map((match) => (
                  <MatchTicket key={match.id} match={match} prediction={predictionByMatch.get(match.id) ?? null} />
                ))}
            </div>
          </div>
        ))}

      {(filter === "todos" || filter === "bracket") &&
        knockoutByPhase.map(([phase, phaseMatches]) => (
          <div key={phase} className="mt-8">
            <div className="mb-3 flex items-center gap-2">
              <svg viewBox="0 0 16 16" className="h-3 w-3 flex-none text-sky-500" aria-hidden="true">
                <path d="M3 1v14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <path d="M3 2 12 4.6 3 7.2Z" fill="currentColor" />
              </svg>
              <h2 className="font-display text-[1.05rem] uppercase tracking-wide text-ink-700">
                {PHASE_LABEL[phase]}
              </h2>
              <span className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
            </div>
            <div className="grid grid-cols-1 gap-3.5 min-[560px]:grid-cols-2 min-[1360px]:grid-cols-4">
              {phaseMatches.map((match) => (
                <MatchTicket key={match.id} match={match} prediction={predictionByMatch.get(match.id) ?? null} />
              ))}
            </div>
          </div>
        ))}
    </section>
  );
}
