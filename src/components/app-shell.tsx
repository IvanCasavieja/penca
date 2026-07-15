"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/partidos", label: "Partidos" },
  { href: "/ranking", label: "Ranking" },
  { href: "/grupos", label: "Mis Grupos" },
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function AppShell({
  profile,
  children,
}: {
  profile: Profile | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const name = profile?.display_name ?? "Vos";

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-border bg-surface px-4 py-3.5 sm:px-8">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-full h-0.5 bg-gradient-to-r from-sky-500 to-sol-500 opacity-60"
        />
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 16 16" className="h-[18px] w-[18px] text-sky-500" aria-hidden="true">
            <path d="M3 1v14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <path d="M3 2 12 4.6 3 7.2Z" fill="currentColor" />
          </svg>
          <div>
            <div className="font-display text-xl leading-none text-ink-900">PENCA</div>
            <div className="mt-0.5 text-[0.625rem] font-bold uppercase tracking-widest text-ink-500">
              Copa América
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="text-right text-[0.8125rem] leading-tight">
            <b className="block text-[0.875rem] font-bold">{name}</b>
          </div>
          <div
            className="flex h-[34px] w-[34px] items-center justify-center rounded-full font-display text-[0.95rem] text-white"
            style={{ background: profile?.avatar_color ?? "#1f7fc4" }}
          >
            {initials(name)}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-sm border border-border px-3 py-1.5 text-xs font-semibold text-ink-500 hover:border-ink-300 hover:text-ink-700"
          >
            Salir
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col sm:flex-row">
        <nav className="flex flex-none gap-0.5 overflow-x-auto border-b border-border bg-surface p-2.5 sm:w-[216px] sm:flex-col sm:border-b-0 sm:border-r sm:p-4">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-none rounded-md px-3 py-2.5 text-[0.875rem] font-semibold transition sm:flex-1 ${
                  active ? "bg-sky-50 text-sky-600" : "text-ink-500 hover:bg-surface-2 hover:text-ink-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-9">
          <div className="mx-auto max-w-[1120px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
