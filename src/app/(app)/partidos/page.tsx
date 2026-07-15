import { createClient } from "@/lib/supabase/server";
import PartidosView from "@/components/partidos/partidos-view";
import type { Match, Prediction } from "@/lib/types";

export default async function PartidosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: matches } = await supabase
    .from("matches")
    .select(
      "*, home_team:home_team_id(id, label, short_code), away_team:away_team_id(id, label, short_code)"
    )
    .order("kickoff_at", { ascending: true });

  const { data: predictions } = user
    ? await supabase.from("predictions").select("*").eq("user_id", user.id)
    : { data: [] as Prediction[] };

  return (
    <PartidosView
      matches={(matches ?? []) as Match[]}
      predictions={(predictions ?? []) as Prediction[]}
    />
  );
}
