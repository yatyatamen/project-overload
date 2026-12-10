import "server-only";

import { createClient } from "@/utils/supabase/server";

export async function getPlayerAccount() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user || authData.user.app_metadata.role === "guardian") {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, player_id, role, department, display_name_en, display_name_zh")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (
    profileError ||
    !profile ||
    profile.role !== "INVESTIGATOR" ||
    typeof profile.player_id !== "string" ||
    !profile.player_id.trim()
  ) {
    return null;
  }

  return { user: authData.user, profile };
}
