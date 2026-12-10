import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getGuardianUser } from "@/utils/supabase/guardian";
import { createAdminClient } from "@/utils/supabase/admin";
import { getGameRuntime } from "@/utils/game/runtime";

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  const guardian = await getGuardianUser();
  if (!guardian) return errorResponse("Guardian access required.", 401);

  const runtime = await getGameRuntime();
  const admin = runtime.admin;
  const startedAt = runtime.board.game_started_at;
  const [
    playersResult,
    assignmentResult,
    codesResult,
    decisionResult,
    tasksResult,
    mirrorsResult,
    verificationResult,
    releaseResult,
    timelineResult,
    messagesResult,
  ] = await Promise.all([
    admin.from("profiles")
      .select("id, player_id, display_name_en, display_name_zh, role, department")
      .eq("role", "INVESTIGATOR")
      .not("player_id", "is", null)
      .order("player_id"),
    admin.from("secret_role_assignments").select("*").eq("id", true).maybeSingle(),
    admin.from("secret_access_codes")
      .select("user_id, secret_role, status, valid_from, redeemed_at, created_at")
      .order("created_at", { ascending: false }).limit(10),
    startedAt
      ? admin.from("x2_decisions")
          .select("choice, delivered_at, deadline_at, submitted_at, status, disclosure_consent, identity_disclosure_consent, x2_confirmed_at")
          .eq("game_started_at", startedAt).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    startedAt
      ? admin.from("x2_private_tasks").select("task_id, submitted_at, submission_result, source_ids")
          .eq("game_started_at", startedAt).order("submitted_at")
      : Promise.resolve({ data: [], error: null }),
    startedAt
      ? admin.from("executive_mirror_records").select("task_id, mirrored_payload, mirrored_at, status")
          .eq("game_started_at", startedAt).order("mirrored_at")
      : Promise.resolve({ data: [], error: null }),
    startedAt
      ? admin.from("x2_verification").select("department, source_authentic, command_date_confirmed, audit_reference, verified_by, verified_at")
          .eq("game_started_at", startedAt).order("verified_at")
      : Promise.resolve({ data: [], error: null }),
    startedAt
      ? admin.from("c31_release_status").select("*").eq("id", true).eq("game_started_at", startedAt).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    admin.from("game_timeline_actions").select("completed_at, completed_by")
      .eq("action_code", "C31_PRIVATE_INSTRUCTIONS").maybeSingle(),
    startedAt
      ? admin.from("secret_role_messages").select("secret_role, message_en, message_zh, created_at")
          .eq("game_started_at", startedAt).order("created_at", { ascending: false }).limit(20)
      : Promise.resolve({ data: [], error: null }),
  ]);
  const failed = [
    playersResult.error,
    assignmentResult.error,
    codesResult.error,
    decisionResult.error,
    tasksResult.error,
    mirrorsResult.error,
    verificationResult.error,
    releaseResult.error,
    timelineResult.error,
    messagesResult.error,
  ].find(Boolean);
  if (failed) return errorResponse("X1/X2 Guardian data could not be loaded.", 503);

  return NextResponse.json(
    {
      players: playersResult.data ?? [],
      assignment: assignmentResult.data,
      codes: codesResult.data ?? [],
      decision: decisionResult.data,
      tasks: tasksResult.data ?? [],
      mirrors: mirrorsResult.data ?? [],
      verifications: verificationResult.data ?? [],
      c31Release: releaseResult.data,
      delivery: timelineResult.data,
      messages: messagesResult.data ?? [],
      elapsedSeconds: runtime.elapsedSeconds,
      gameState: runtime.gameState,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const guardian = await getGuardianUser();
  if (!guardian) return errorResponse("Guardian access required.", 401);
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return errorResponse("Invalid Guardian action.");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return errorResponse("Invalid Guardian action.");
  }

  const admin = createAdminClient();
  if (body.action === "assign_secret_roles") {
    if (
      typeof body.x1UserId !== "string" ||
      typeof body.x2UserId !== "string" ||
      body.x1UserId === body.x2UserId
    ) {
      return errorResponse("Choose two different investigator profiles.");
    }
    const x1Code = randomBytes(24).toString("base64url");
    const x2Code = randomBytes(24).toString("base64url");
    const { data, error } = await admin.rpc("guardian_assign_secret_roles", {
      p_x1_user_id: body.x1UserId,
      p_x2_user_id: body.x2UserId,
      p_x1_code_hash: createHash("sha256").update(x1Code).digest("hex"),
      p_x2_code_hash: createHash("sha256").update(x2Code).digest("hex"),
      p_guardian_id: guardian.id,
    });
    if (error) return errorResponse(error.message || "Secret roles could not be assigned.", 409);
    return NextResponse.json(
      { ok: true, assignment: data, accessCodes: { X1: x1Code, X2: x2Code } },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (body.action === "confirm_x2_delivery") {
    const { data, error } = await admin.rpc("guardian_confirm_x2_delivery", {
      p_guardian_id: guardian.id,
    });
    if (error) return errorResponse(error.message || "X2 delivery could not be confirmed.", 409);
    return NextResponse.json({ ok: true, deliveredAt: data }, { headers: { "Cache-Control": "no-store" } });
  }

  if (body.action === "record_c31_verification") {
    if (
      typeof body.department !== "string" ||
      typeof body.auditReference !== "string" ||
      body.sourceAuthentic !== true ||
      body.commandDateConfirmed !== true
    ) {
      return errorResponse("Confirm the source and command date and provide its audit reference.");
    }
    const { data: department, error: departmentError } = await admin
      .from("profiles")
      .select("department")
      .eq("role", "INVESTIGATOR")
      .eq("department", body.department)
      .limit(1)
      .maybeSingle();
    if (departmentError || !department) {
      return errorResponse("Choose a department assigned to an existing player.", 400);
    }
    const { data, error } = await admin.rpc("guardian_record_c31_verification", {
      p_department: body.department,
      p_source_authentic: true,
      p_command_date_confirmed: true,
      p_audit_reference: body.auditReference,
      p_guardian_id: guardian.id,
    });
    if (error) return errorResponse(error.message || "Department verification could not be recorded.", 409);
    return NextResponse.json({ ok: true, verifiedAt: data }, { headers: { "Cache-Control": "no-store" } });
  }

  if (body.action === "send_secret_message") {
    if (
      (body.role !== "X1" && body.role !== "X2") ||
      typeof body.messageEn !== "string" ||
      typeof body.messageZh !== "string" ||
      !body.messageEn.trim() ||
      !body.messageZh.trim() ||
      body.messageEn.length > 1000 ||
      body.messageZh.length > 1000
    ) {
      return errorResponse("Choose one role and enter both message languages.");
    }
    const runtime = await getGameRuntime();
    if (!runtime.board.game_started_at) return errorResponse("Start the operation before sending private messages.", 409);
    const { error } = await admin.from("secret_role_messages").insert({
      game_started_at: runtime.board.game_started_at,
      secret_role: body.role,
      message_en: body.messageEn.trim(),
      message_zh: body.messageZh.trim(),
      created_by: guardian.id,
    });
    if (error) return errorResponse("Private role message could not be sent.", 503);
    await admin.from("private_workflow_audit").insert({
      game_started_at: runtime.board.game_started_at,
      actor_id: guardian.id,
      action: "secret_role_message_sent",
      details: { role: body.role },
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }

  return errorResponse("Unknown Guardian action.", 404);
}
