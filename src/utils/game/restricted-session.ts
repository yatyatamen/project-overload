import "server-only";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { createAdminClient } from "@/utils/supabase/admin";
import { getGameRuntime } from "@/utils/game/runtime";

export async function getRestrictedSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("x1x2_access")?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;

  const admin = createAdminClient();
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const runtime = await getGameRuntime();
  const { data: accessSession, error } = await admin
    .from("secret_access_sessions")
    .select("user_id, secret_role, game_started_at, expires_at, revoked_at")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (
    error ||
    !accessSession ||
    accessSession.revoked_at ||
    Date.parse(accessSession.expires_at) <= Date.now()
  ) {
    return null;
  }

  const startedAt = runtime.board.game_started_at;
  if (startedAt !== accessSession.game_started_at) return null;

  let assignmentQuery = admin.from("secret_role_assignments").select("*").eq("id", true);
  assignmentQuery = startedAt
    ? assignmentQuery.eq("game_started_at", startedAt).eq("assignment_locked", true)
    : assignmentQuery.is("game_started_at", null).eq("assignment_locked", false);
  const { data: assignment, error: assignmentError } = await assignmentQuery.single();

  if (
    assignmentError ||
    (accessSession.secret_role === "X1" && assignment.x1_user_id !== accessSession.user_id) ||
    (accessSession.secret_role === "X2" && assignment.x2_user_id !== accessSession.user_id)
  ) {
    return null;
  }

  let privateInstructionsDelivered = false;
  if (startedAt) {
    const { data: delivery, error: deliveryError } = await admin
      .from("game_timeline_actions")
      .select("completed_at")
      .eq("action_code", "C31_PRIVATE_INSTRUCTIONS")
      .maybeSingle();
    if (deliveryError) return null;
    privateInstructionsDelivered = Boolean(delivery?.completed_at);
  }

  return {
    admin,
    player: { user: { id: accessSession.user_id } },
    assignment,
    role: accessSession.secret_role as "X1" | "X2",
    gameStartedAt: accessSession.game_started_at,
    privateInstructionsDelivered,
    runtime,
  };
}
