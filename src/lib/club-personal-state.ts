import { getKstDateKey } from "@/lib/club-voting";
import { createClient } from "@/lib/supabase/client";

// Browser-side reads of the visitor's own rows (RLS applies). Keeping them out of the
// server render is what lets the club pages be cached for everyone.

async function getSessionUserId(supabase: ReturnType<typeof createClient>) {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/** Club ids voted for today (KST), or null when logged out. */
export async function loadMyVotedClubIdsToday(): Promise<string[] | null> {
  const supabase = createClient();
  const userId = await getSessionUserId(supabase);
  if (!userId) return null;

  const { data, error } = await supabase
    .from("club_votes")
    .select("club_id")
    .eq("user_id", userId)
    .eq("vote_date_kst", getKstDateKey(new Date()));

  if (error) console.error("Error loading today's club votes:", error);

  return (data ?? []).map((vote) => vote.club_id as string);
}

/** Whether the visitor belongs to the club; false when logged out. */
export async function loadIsClubMember(clubId: string): Promise<boolean> {
  const supabase = createClient();
  const userId = await getSessionUserId(supabase);
  if (!userId) return false;

  const { data, error } = await supabase
    .from("club_memberships")
    .select("id")
    .eq("club_id", clubId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) console.error("Error loading club membership:", error);

  return Boolean(data);
}
