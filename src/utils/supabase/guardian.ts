import "server-only";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { createAdminClient } from "@/utils/supabase/admin";

export async function getGuardianUser() {
  const token = (await cookies()).get("guardian_access")?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;

  const admin = createAdminClient();
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { data: session, error: sessionError } = await admin
    .from("guardian_access_sessions")
    .select("guardian_user_id, expires_at, revoked_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (
    sessionError ||
    !session ||
    session.revoked_at ||
    Date.parse(session.expires_at) <= Date.now()
  ) {
    return null;
  }

  const guardianUserId = session.guardian_user_id;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(guardianUserId)) {
    return null;
  }

  const { data, error } = await admin.auth.admin.getUserById(guardianUserId);
  if (error || !data.user || data.user.app_metadata.role !== "guardian") return null;
  return data.user;
}
