"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { GroupWithMembers } from "@/app/(app)/grupos/page";

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 20);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "grupo"}-${suffix}`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

export default function GruposView({
  groups,
  userId,
}: {
  groups: GroupWithMembers[];
  userId: string;
}) {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function handleCreate() {
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const slug = slugify(name);

    const { data: group, error: groupError } = await supabase
      .from("groups")
      .insert({ name: name.trim(), invite_slug: slug, owner_id: userId })
      .select()
      .single();

    if (groupError || !group) {
      setError("No pudimos crear el grupo. Probá de nuevo.");
      setBusy(false);
      return;
    }

    await supabase.from("group_members").insert({ group_id: group.id, user_id: userId });

    setBusy(false);
    setName("");
    setShowCreate(false);
    router.refresh();
  }

  async function handleJoin() {
    const slug = code.trim().split("/").pop();
    if (!slug) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();

    const { data: group, error: findError } = await supabase
      .from("groups")
      .select("id")
      .eq("invite_slug", slug)
      .single();

    if (findError || !group) {
      setError("No encontramos ningún grupo con ese código o link.");
      setBusy(false);
      return;
    }

    await supabase.from("group_members").upsert({ group_id: group.id, user_id: userId });

    setBusy(false);
    setCode("");
    setShowJoin(false);
    router.refresh();
  }

  function copyInvite(slug: string) {
    const link = `penca.uy/g/${slug}`;
    navigator.clipboard?.writeText(link).then(() => {
      setCopied(slug);
      setTimeout(() => setCopied(null), 1600);
    });
  }

  return (
    <section>
      <div className="mb-6">
        <h1 className="font-display text-3xl tracking-wide">Mis grupos</h1>
        <p className="mt-1.5 max-w-[60ch] text-[0.9375rem] leading-relaxed text-ink-500">
          Creá un grupo, invitá a tus amigos por link y competí con el mismo puntaje de la penca
          general, pero en tu propia tabla.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="rounded-md bg-sky-500 px-4 py-2.5 text-[0.8438rem] font-bold text-white hover:bg-sky-600"
        >
          + Crear grupo
        </button>
        <button
          type="button"
          onClick={() => setShowJoin((v) => !v)}
          className="rounded-md border border-border bg-surface px-4 py-2.5 text-[0.8438rem] font-bold text-ink-700 hover:border-sky-300 hover:text-sky-600"
        >
          Unirme con un link
        </button>
      </div>

      {showCreate && (
        <InlineForm
          label="Nombre del grupo"
          placeholder="Ej: Los Charrúas del Barrio"
          value={name}
          onChange={setName}
          onSubmit={handleCreate}
          submitLabel="Crear"
          busy={busy}
        />
      )}
      {showJoin && (
        <InlineForm
          label="Link o código de invitación"
          placeholder="penca.uy/g/xxxxxx"
          value={code}
          onChange={setCode}
          onSubmit={handleJoin}
          submitLabel="Unirme"
          busy={busy}
        />
      )}
      {error && <p className="mb-4 text-sm font-semibold text-brick-600">{error}</p>}

      {groups.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-surface p-8 text-center text-sm text-ink-500">
          Todavía no estás en ningún grupo — creá uno o pedile el link a un amigo.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[560px]:grid-cols-2 min-[900px]:grid-cols-3">
          {groups.map((group) => (
            <div
              key={group.id}
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4.5"
              style={{ clipPath: "polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 0 100%)" }}
            >
              <div>
                <h3 className="text-[1.0625rem] font-bold">{group.name}</h3>
                <div className="mt-0.5 text-xs text-ink-500">
                  {group.members.length} integrante{group.members.length === 1 ? "" : "s"}
                  {group.owner_id === userId && " · vos sos admin"}
                </div>
              </div>

              {group.members.length > 0 && (
                <div className="flex flex-col gap-1.5 rounded-sm bg-surface-2 p-2.5">
                  {group.members.slice(0, 3).map((m, i) => (
                    <div key={m.user_id} className="flex items-center gap-2 text-[0.8125rem]">
                      <span className="w-4 font-display text-ink-300">{i + 1}.º</span>
                      <span className="flex-1 truncate font-semibold">
                        {m.user_id === userId ? "Vos" : m.display_name}
                      </span>
                      <span className="font-bold tabular-nums text-sky-600">{m.total_points}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-auto flex items-center gap-2">
                <span className="flex-1 truncate rounded-sm border border-border bg-surface-2 px-2.5 py-1.5 text-xs tabular-nums text-ink-500">
                  penca.uy/g/{group.invite_slug}
                </span>
                <button
                  type="button"
                  onClick={() => copyInvite(group.invite_slug)}
                  className={`flex-none rounded-sm px-2.5 py-1.5 text-xs font-bold text-white transition ${
                    copied === group.invite_slug ? "bg-grass-600" : "bg-ink-900"
                  }`}
                >
                  {copied === group.invite_slug ? "¡Copiado!" : "Copiar"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function InlineForm({
  label,
  placeholder,
  value,
  onChange,
  onSubmit,
  submitLabel,
  busy,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  submitLabel: string;
  busy: boolean;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-2.5 rounded-md border border-dashed border-sky-300 bg-surface p-4">
      <div className="min-w-[200px] flex-1">
        <label className="mb-1.5 block text-xs font-semibold text-ink-500">{label}</label>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSubmit()}
          placeholder={placeholder}
          maxLength={40}
          className="w-full rounded-md border border-border bg-surface-2 px-3 py-2.5 text-[0.9375rem] focus:border-sky-500"
        />
      </div>
      <button
        type="button"
        onClick={onSubmit}
        disabled={busy}
        className="rounded-md bg-sky-500 px-5 py-2.5 text-[0.9375rem] font-bold text-white hover:bg-sky-600 disabled:opacity-60"
      >
        {busy ? "…" : submitLabel}
      </button>
    </div>
  );
}
