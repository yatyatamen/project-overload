import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";

const SESSION_SECONDS = 8 * 60 * 60;
const ROLE_SESSION_SECONDS = 30 * 24 * 60 * 60;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function matchesCode(submitted: string, expected: string | undefined) {
  if (!expected || expected.length < 32 || expected.length > 128) return false;
  const submittedHash = createHash("sha256").update(submitted).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(submittedHash, expectedHash);
}

function setSessionCookie(response: NextResponse, name: string, token: string, maxAge: number) {
  response.cookies.set(name, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge,
  });
}

async function createGuardianSession(
  admin: ReturnType<typeof createAdminClient>,
  guardianUserId: string,
) {
  if (!UUID_PATTERN.test(guardianUserId)) {
    return errorResponse("Guardian access is not configured for this code.", 503);
  }

  const { data: guardianResult, error: guardianError } =
    await admin.auth.admin.getUserById(guardianUserId);
  if (
    guardianError ||
    !guardianResult.user ||
    guardianResult.user.app_metadata.role !== "guardian"
  ) {
    return errorResponse("Guardian access is not configured for this code.", 503);
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000).toISOString();
  const { error } = await admin.from("guardian_access_sessions").insert({
    token_hash: tokenHash,
    guardian_user_id: guardianUserId,
    expires_at: expiresAt,
  });
  if (error) return errorResponse("Guardian access could not be established.", 503);

  const response = NextResponse.json(
    { ok: true, destination: "/admin" },
    { headers: { "Cache-Control": "no-store" } },
  );
  setSessionCookie(response, "guardian_access", token, SESSION_SECONDS);
  return response;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Enter a valid access code.", 400);
  }
  if (
    !body ||
    typeof body !== "object" ||
    !("code" in body) ||
    typeof body.code !== "string" ||
    body.code.trim().length < 16 ||
    body.code.trim().length > 128
  ) {
    return errorResponse("Enter a valid access code.", 400);
  }

  const code = body.code.trim();
  const admin = createAdminClient();

  if (matchesCode(code, process.env.GUARDIAN_ACCESS_CODE)) {
    const guardianUserId = process.env.GUARDIAN_ACCESS_USER_ID;
    if (!guardianUserId || !UUID_PATTERN.test(guardianUserId)) {
      return errorResponse("Guardian code access is not configured.", 503);
    }
    return createGuardianSession(admin, guardianUserId);
  }

  const codeHash = createHash("sha256").update(code).digest("hex");
  const { data: guardianCode, error: guardianCodeError } = await admin
    .from("guardian_access_codes")
    .select("guardian_user_id, expires_at")
    .eq("code_hash", codeHash)
    .eq("status", "ACTIVE")
    .maybeSingle();
  if (guardianCodeError) {
    return errorResponse("Code access is temporarily unavailable.", 503);
  }
  if (guardianCode) {
    if (Date.parse(guardianCode.expires_at) <= Date.now()) {
      return errorResponse("Access code is invalid or expired.", 403);
    }
    return createGuardianSession(admin, guardianCode.guardian_user_id);
  }

  const { data: accessCode, error: lookupError } = await admin
    .from("secret_access_codes")
    .select("user_id")
    .eq("code_hash", codeHash)
    .in("status", ["READY", "REDEEMED"])
    .maybeSingle();
  if (lookupError) {
    return errorResponse("Code access is temporarily unavailable.", 503);
  }
  if (!accessCode) return errorResponse("Access code is invalid or unavailable.", 403);

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const { data, error } = await admin.rpc("redeem_secret_access_code", {
    p_user_id: accessCode.user_id,
    p_code_hash: codeHash,
    p_token_hash: tokenHash,
  });
  if (error || !Array.isArray(data) || !data[0]?.secret_role) {
    return errorResponse("Access code is invalid or unavailable.", 403);
  }

  const response = NextResponse.json(
    { ok: true, destination: "/" },
    { headers: { "Cache-Control": "no-store" } },
  );
  setSessionCookie(response, "x1x2_access", token, ROLE_SESSION_SECONDS);
  return response;
}
