"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ConfettiCanvas from "@/components/confetti-canvas";

const AVATAR_COLORS = ["#1f7fc4", "#1a6aa3", "#dfa23a", "#b5523a", "#3f8a53", "#17527d"];

function pickAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export default function LoginScreen() {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleEnter() {
    const displayName = name.trim() || "Hincha Celeste";
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { data, error: authError } = await supabase.auth.signInAnonymously();

    if (authError || !data.user) {
      setError("No pudimos ingresar. Probá de nuevo en un toque.");
      setLoading(false);
      return;
    }

    const { error: profileError } = await supabase.from("profiles").upsert({
      id: data.user.id,
      display_name: displayName,
      avatar_color: pickAvatarColor(displayName),
    });

    if (profileError) {
      setError("No pudimos guardar tu perfil. Probá de nuevo en un toque.");
      setLoading(false);
      return;
    }

    router.push("/partidos");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-sky-50 via-sky-200 to-sky-500 px-5 py-10 text-center text-ink-900">
      <ConfettiCanvas />
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-0 py-8">
        <div className="mb-3 flex gap-2 text-sol-600" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <svg key={i} viewBox="0 0 20 20" className="h-3.5 w-3.5">
              <path
                d="M10 2.5 12.2 7.6 17.7 8.2 13.6 11.8 14.8 17.3 10 14.4 5.2 17.3 6.4 11.8 2.3 8.2 7.8 7.6Z"
                fill="currentColor"
              />
            </svg>
          ))}
        </div>

        <h1 className="font-display text-[3.4rem] leading-[0.88] tracking-wide sm:text-[4.6rem]">
          PENCA
        </h1>
        <p className="-mt-1 rotate-[-2deg] font-script text-3xl text-sky-600 sm:text-4xl">
          Copa América
        </p>
        <span className="my-4 h-[3px] w-16 rounded-full bg-sol-500" />

        <p className="max-w-sm text-[0.95rem] leading-relaxed text-ink-700">
          Pronosticá el marcador de cada partido, sumá puntos y peleala en el ranking o en tu
          grupo de amigos.
        </p>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          aria-expanded={showForm}
          className="mt-7 inline-flex items-center gap-2.5 rounded-full bg-gradient-to-b from-sol-400 to-sol-600 px-7 py-3.5 text-[0.9375rem] font-extrabold text-[#28180a] shadow-[0_12px_26px_-10px_rgba(223,162,58,0.6)] transition hover:brightness-105 active:scale-[0.98]"
        >
          <span className="flex h-[22px] w-[22px] items-center justify-center rounded-md bg-black/15 font-display text-xs">
            TI
          </span>
          Ingresar con Tienda Inglesa
        </button>

        <div
          className={`w-full max-w-sm overflow-hidden transition-[max-height] duration-300 ${
            showForm ? "mt-4 max-h-64" : "max-h-0"
          }`}
        >
          <div className="rounded-md border border-border bg-surface p-4 text-left shadow-lg">
            <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-ink-500">
              ¿Cómo te llamás?
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleEnter()}
              maxLength={40}
              autoComplete="off"
              placeholder="Nombre y apellido"
              className="w-full rounded-md border border-border bg-surface-2 px-3 py-2.5 text-[0.9375rem] text-ink-900 focus:border-sky-500"
            />
            {error && <p className="mt-2 text-xs font-semibold text-brick-600">{error}</p>}
            <button
              type="button"
              onClick={handleEnter}
              disabled={loading}
              className="mt-3 w-full rounded-md bg-sky-500 py-2.5 text-[0.9375rem] font-bold text-white transition hover:bg-sky-600 disabled:opacity-60"
            >
              {loading ? "Entrando…" : "Entrar a la penca"}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowRules((v) => !v)}
          aria-expanded={showRules}
          className="mt-5 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-sky-700 underline underline-offset-4"
        >
          ¿Cómo se puntúa?
          <svg
            viewBox="0 0 12 8"
            className={`h-2.5 w-2.5 transition-transform ${showRules ? "rotate-180" : ""}`}
            aria-hidden="true"
          >
            <path
              d="M1 1.5 6 6.5 11 1.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div
          className={`w-full max-w-sm overflow-hidden transition-[max-height] duration-300 ${
            showRules ? "mt-3 max-h-64" : "max-h-0"
          }`}
        >
          <p className="rounded-md border border-border bg-surface p-4 text-left text-[0.8125rem] leading-relaxed text-ink-700 shadow">
            Predecís el marcador de cada partido. <b className="text-ink-900">+1 punto</b> por
            cada equipo al que le acertás los goles, y{" "}
            <b className="text-ink-900">+3 puntos</b> si acertás el resultado — hasta{" "}
            <b className="text-ink-900">5 puntos</b> por partido. En cuartos, semis, tercer
            puesto y final el resultado vale por quién gana el partido al final: en los 90&apos;,
            en el alargue o por penales.
          </p>
        </div>
      </div>

      <div className="relative flex flex-col items-center gap-2 rounded-2xl bg-white/80 px-6 py-3.5 shadow-lg backdrop-blur">
        <div className="flex items-center gap-2 font-display text-base text-ink-900">
          <span className="flex h-[22px] w-[22px] items-center justify-center rounded-md bg-sky-500 text-xs text-white">
            TI
          </span>
          Tienda Inglesa
        </div>
        <p className="max-w-sm text-center text-xs text-ink-700">
          Login simulado — todavía no tenemos acceso a la API real de Tienda Inglesa. Por ahora
          entrás con cualquier nombre.
        </p>
      </div>
    </main>
  );
}
