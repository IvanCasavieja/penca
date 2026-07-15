import { createClient } from "@/lib/supabase/server";
import GruposView from "@/components/grupos/grupos-view";
import type { LeaderboardRow } from "@/lib/types";

export interface GroupWithMembers {
  id: string;
  name: string;
  invite_slug: string;
  owner_id: string;
  members: LeaderboardRow[];
}

export default async function GruposPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: memberships } = await supabase
    .from("group_members")
    .select("groups(id, name, invite_slug, owner_id)")
    .eq("user_id", user.id);

  const groups = (memberships ?? [])
    .map((m) => m.groups)
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  const groupsWithMembers: GroupWithMembers[] = await Promise.all(
    groups.map(async (group) => {
      const { data: roster } = await supabase
        .from("group_members")
        .select("user_id")
        .eq("group_id", group.id);

      const memberIds = (roster ?? []).map((r) => r.user_id);
      const { data: leaderboard } = await supabase
        .from("leaderboard")
        .select("*")
        .in("user_id", memberIds.length ? memberIds : ["00000000-0000-0000-0000-000000000000"]);

      const members = ((leaderboard ?? []) as LeaderboardRow[]).sort(
        (a, b) => b.total_points - a.total_points
      );

      return { ...group, members };
    })
  );

  return <GruposView groups={groupsWithMembers} userId={user.id} />;
}
