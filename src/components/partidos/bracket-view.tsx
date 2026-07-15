"use client";

import { useLayoutEffect, useRef } from "react";
import type { Match, Prediction } from "@/lib/types";
import MatchTicket from "./match-ticket";

const LINKS = [
  { a: "cuartos-1", b: "cuartos-2", to: "semi-1" },
  { a: "cuartos-3", b: "cuartos-4", to: "semi-2" },
  { a: "semi-1", b: "semi-2", to: "final" },
] as const;

export default function BracketView({
  matches,
  predictionByMatch,
}: {
  matches: Match[];
  predictionByMatch: Map<string, Prediction>;
}) {
  const bySlot = new Map(matches.filter((m) => m.bracket_slot).map((m) => [m.bracket_slot as string, m]));
  const cuartos = ["cuartos-1", "cuartos-2", "cuartos-3", "cuartos-4"].map((s) => bySlot.get(s)).filter(Boolean) as Match[];
  const semis = ["semi-1", "semi-2"].map((s) => bySlot.get(s)).filter(Boolean) as Match[];
  const final = bySlot.get("final");
  const tercero = bySlot.get("tercero");

  const scrollRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  function setNodeRef(slot: string) {
    return (el: HTMLDivElement | null) => {
      if (el) nodeRefs.current.set(slot, el);
      else nodeRefs.current.delete(slot);
    };
  }

  useLayoutEffect(() => {
    function draw() {
      const scroller = scrollRef.current;
      const svg = svgRef.current;
      if (!scroller || !svg) return;

      const containerRect = scroller.getBoundingClientRect();
      const width = scroller.scrollWidth;
      const height = scroller.scrollHeight;
      svg.setAttribute("width", String(width));
      svg.setAttribute("height", String(height));
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      while (svg.firstChild) svg.removeChild(svg.firstChild);

      function point(slot: string, edge: "left" | "right") {
        const el = nodeRefs.current.get(slot);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const x = (edge === "right" ? r.right : r.left) - containerRect.left + scroller.scrollLeft;
        const y = r.top - containerRect.top + scroller.scrollTop + r.height / 2;
        return { x, y };
      }

      function drawPath(p1: { x: number; y: number }, p2: { x: number; y: number }, solid: string | null) {
        const mx = (p1.x + p2.x) / 2;
        const d = `M${p1.x},${p1.y} C${mx},${p1.y} ${mx},${p2.y} ${p2.x},${p2.y}`;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke-linecap", "round");
        if (solid) {
          path.setAttribute("stroke", solid);
          path.setAttribute("stroke-width", "2.5");
        } else {
          path.setAttribute("stroke", "#c3d8e6");
          path.setAttribute("stroke-width", "2");
          path.setAttribute("stroke-dasharray", "4 5");
        }
        svg.appendChild(path);
      }

      LINKS.forEach(({ a, b, to }) => {
        const toPoint = point(to, "left");
        if (!toPoint) return;
        [a, b].forEach((slot) => {
          const match = bySlot.get(slot);
          const fromPoint = point(slot, "right");
          if (!fromPoint) return;
          drawPath(fromPoint, toPoint, match?.status === "finished" ? "#2f6d40" : null);
        });
      });

      const terceroPoint = point("tercero", "left");
      if (terceroPoint) {
        ["semi-1", "semi-2"].forEach((slot) => {
          const fromPoint = point(slot, "right");
          if (fromPoint) drawPath(fromPoint, terceroPoint, null);
        });
      }
    }

    draw();
    const ro = new ResizeObserver(draw);
    if (scrollRef.current) ro.observe(scrollRef.current);
    window.addEventListener("resize", draw);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", draw);
    };
  });

  return (
    <div className="relative mt-4">
      <p className="mb-2 text-[0.8125rem] text-ink-500">
        Los ganadores avanzan por la línea llena; los cruces sin definir esperan en punteado.
      </p>
      <div ref={scrollRef} className="relative overflow-x-auto pb-5 pt-8">
        <svg ref={svgRef} className="pointer-events-none absolute left-0 top-0 overflow-visible" />
        <div className="relative flex items-stretch gap-16">
          <BracketColumn label="Cuartos de final">
            {cuartos.map((m) => (
              <div key={m.id} ref={setNodeRef(m.bracket_slot!)} className="w-[260px]">
                <MatchTicket match={m} prediction={predictionByMatch.get(m.id) ?? null} />
              </div>
            ))}
          </BracketColumn>

          <BracketColumn label="Semifinales">
            {semis.map((m) => (
              <div key={m.id} ref={setNodeRef(m.bracket_slot!)} className="w-[260px]">
                <MatchTicket match={m} prediction={predictionByMatch.get(m.id) ?? null} />
              </div>
            ))}
          </BracketColumn>

          <BracketColumn label="Final" center>
            {final && (
              <div ref={setNodeRef("final")} className="w-[260px]">
                <MatchTicket match={final} prediction={predictionByMatch.get(final.id) ?? null} />
              </div>
            )}
            {tercero && (
              <>
                <div className="mt-1.5 flex items-center gap-1.5 border-t border-dashed border-border pt-4 text-[0.6875rem] font-bold text-ink-500">
                  <svg viewBox="0 0 20 20" className="h-3 w-3 text-sol-500" aria-hidden="true">
                    <path d="M10 2.5 12.2 7.6 17.7 8.2 13.6 11.8 14.8 17.3 10 14.4 5.2 17.3 6.4 11.8 2.3 8.2 7.8 7.6Z" fill="currentColor" />
                  </svg>
                  Tercer puesto — entre los perdedores de las semis
                </div>
                <div ref={setNodeRef("tercero")} className="w-[260px] scale-[0.96] opacity-90 transition hover:scale-100 hover:opacity-100">
                  <MatchTicket match={tercero} prediction={predictionByMatch.get(tercero.id) ?? null} />
                </div>
              </>
            )}
          </BracketColumn>
        </div>
      </div>
    </div>
  );
}

function BracketColumn({
  label,
  center,
  children,
}: {
  label: string;
  center?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`relative flex flex-none flex-col gap-5 ${center ? "justify-center" : "justify-around"}`}>
      <span className="absolute -top-7 left-0 right-0 text-center font-display text-sm uppercase tracking-wide text-ink-500">
        {label}
      </span>
      {children}
    </div>
  );
}
