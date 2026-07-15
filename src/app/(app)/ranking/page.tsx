import { createClient } from "@/lib/supabase/server";
import type { LeaderboardRow } from "@/lib/types";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default async function RankingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase.from("leaderboard").select("*");
  const rows = (data ?? []) as LeaderboardRow[];

  const [first, second, third, ...rest] = rows;
  const youIndex = rows.findIndex((r) => r.user_id === user?.id);

  return (
    <section>
      <div className="mb-6">
        <h1 className="font-display text-3xl tracking-wide">Ranking general</h1>
        <p className="mt-1.5 max-w-[60ch] text-[0.9375rem] leading-relaxed text-ink-500">
          Puntos acumulados por cada participante en toda la Copa América. Se actualiza
          automáticamente al terminar cada partido.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[second, first, third].map((row, i) =>
              row ? (
                <PodiumCard
                  key={row.user_id}
                  row={row}
                  rank={i === 1 ? 1 : i === 0 ? 2 : 3}
                  className={i === 1 ? "sm:order-2 border-sol-500 bg-gradient-to-b from-sky-50 to-surface" : i === 0 ? "sm:order-1" : "sm:order-3"}
                />
              ) : (
                <div key={i} className={i === 1 ? "sm:order-2" : i === 0 ? "sm:order-1" : "sm:order-3"} />
              )
            )}
          </div>

          <div className="overflow-hidden rounded-md border border-border bg-surface">
            {rest.map((row, i) => (
              <RankRow key={row.user_id} row={row} pos={i + 4} highlighted={row.user_id === user?.id} />
            ))}
            {youIndex >= 4 && youIndex - 4 >= rest.length && (
              <RankRow row={rows[youIndex]} pos={youIndex + 1} highlighted />
            )}
          </div>
        </>
      )}
    </section>
  );
}

function PodiumCard({ row, rank, className = "" }: { row: LeaderboardRow; rank: number; className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-2 rounded-md border border-border bg-surface p-4.5 text-center ${className}`}>
      {rank === 1 && (
        <svg viewBox="0 0 20 20" className="h-5 w-5 text-sol-500" aria-hidden="true">
          <path d="M10 2.5 12.2 7.6 17.7 8.2 13.6 11.8 14.8 17.3 10 14.4 5.2 17.3 6.4 11.8 2.3 8.2 7.8 7.6Z" fill="currentColor" />
        </svg>
      )}
      <div
        className={`flex items-center justify-center rounded-full font-display text-white ${rank === 1 ? "h-14 w-14 text-xl" : "h-11 w-11 text-lg"}`}
        style={{ background: rank === 1 ? "#dfa23a" : row.avatar_color }}
      >
        {initials(row.display_name)}
      </div>
      <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-ink-300">{rank}.º</span>
      <span className="text-sm font-bold">{row.display_name}</span>
      <span className="font-display text-2xl text-sky-600">{row.total_points}</span>
    </div>
  );
}

function RankRow({ row, pos, highlighted }: { row: LeaderboardRow; pos: number; highlighted?: boolean }) {
  return (
    <div
      className={`grid grid-cols-[34px_34px_1fr_auto] items-center gap-3 border-b border-border px-4 py-2.5 last:border-b-0 ${
        highlighted ? "bg-sky-50" : ""
      }`}
    >
      <span className="font-display text-lg tabular-nums text-ink-300">{pos}</span>
      <span
        className="flex h-[26px] w-[26px] items-center justify-center rounded-full text-[0.7rem] text-white"
        style={{ background: row.avatar_color }}
      >
        {initials(row.display_name)}
      </span>
      <span className={`text-[0.875rem] font-semibold ${highlighted ? "text-sky-600" : ""}`}>{row.display_name}</span>
      <span className="text-right text-[0.9375rem] font-bold tabular-nums">{row.total_points}</span>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-md border border-dashed border-border bg-surface p-8 text-center text-sm text-ink-500">
      Todavía nadie sumó puntos — el ranking arranca en cuanto se juegue el primer partido.
    </div>
  );
}
