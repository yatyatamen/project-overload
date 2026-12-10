import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";
import {
  createFinalAuthorizationSession,
  FINAL_AUTHORIZATION_COOKIE,
  FINAL_AUTHORIZATION_SESSION_SECONDS,
} from "@/utils/game/final-authorization-session";
import { normalizeFinalCode } from "@/utils/game/final-code";
import {
  FINAL_CODE_RELEASE_SECONDS,
  getGameRuntime,
} from "@/utils/game/runtime";
const MAX_ATTEMPTS_PER_WINDOW = 20;

async function getCodeAvailability() {
  const runtime = await getGameRuntime();
  return {
    open:
      runtime.board.game_started_at !== null &&
      ["ACTIVE", "PAUSED", "COMPLETED"].includes(runtime.gameState) &&
      runtime.elapsedSeconds >= FINAL_CODE_RELEASE_SECONDS,
  };
}

export async function GET() {
  try {
    const availability = await getCodeAvailability();
    return NextResponse.json(availability, {
      status: availability.open ? 200 : 404,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      {
        open: false,
        error: "Final Code availability is temporarily unavailable. / 最終核准暫時未能顯示。",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  let submittedCode: unknown;
  try {
    const body = (await request.json()) as { code?: unknown };
    submittedCode = body.code;
  } catch {
    return NextResponse.json({ error: "Invalid submission. / 提交資料無效。" }, { status: 400 });
  }

  if (typeof submittedCode !== "string" || submittedCode.length > 200) {
    return NextResponse.json({ error: "Invalid submission. / 提交資料無效。" }, { status: 400 });
  }

  let availability: { open: boolean };
  try {
    availability = await getCodeAvailability();
  } catch {
    return NextResponse.json(
      {
        error: "Final Code availability is temporarily unavailable. / 最終核准暫時未能顯示。",
      },
      { status: 503 },
    );
  }

  if (!availability.open) {
    return NextResponse.json(
      { open: false, error: "Final authorization is not available yet. / 最終核准尚未開放。" },
      { status: 403 },
    );
  }

  const expectedCode = process.env.FINAL_AUTHORIZATION_CODE;
  if (!expectedCode) {
    return NextResponse.json(
      { error: "Final Code has not been configured by the Guardian. / 最終核准尚未由 Guardian 設定。" },
      { status: 503 },
    );
  }

  const admin = createAdminClient();
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ipAddress =
    request.headers.get("x-real-ip") ?? forwardedFor?.split(",")[0]?.trim() ?? "unknown";
  const ipHash = createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update(ipAddress)
    .digest("hex");

  const { data: attemptCount, error: rateError } = await admin.rpc(
    "consume_final_code_attempt",
    { p_ip_hash: ipHash },
  );

  if (rateError) {
    return NextResponse.json(
      { error: "Submission could not be processed. Please try again. / 提交未能處理，請重試。" },
      { status: 503 },
    );
  }

  if (Number(attemptCount) > MAX_ATTEMPTS_PER_WINDOW) {
    return NextResponse.json(
      {
        succeeded: false,
        message:
          "No matching authorization. Check the team's final record and try again. / 找不到相符的核准記錄。請核對隊伍的最終資料後再試。",
      },
      { status: 200 },
    );
  }

  const succeeded =
    normalizeFinalCode(submittedCode) === normalizeFinalCode(expectedCode);
  const { error: logError } = await admin
    .from("final_code_attempts")
    .insert({ succeeded });

  if (logError) {
    return NextResponse.json(
      { error: "Submission could not be recorded. Please try again. / 提交未能記錄，請重試。" },
      { status: 503 },
    );
  }

  const response = NextResponse.json({
    succeeded,
    message: succeeded
      ? "H-001 authorization recorded. Continue with the paper preservation checklist. / H-001 核准已記錄。請繼續完成紙本保存核對表。"
      : "No matching authorization. Check the team's final record and try again. / 找不到相符的核准記錄。請核對隊伍的最終資料後再試。",
  });

  if (succeeded) {
    response.cookies.set(
      FINAL_AUTHORIZATION_COOKIE,
      createFinalAuthorizationSession(),
      {
        httpOnly: true,
        secure: new URL(request.url).protocol === "https:",
        sameSite: "strict",
        path: "/final-success",
        maxAge: FINAL_AUTHORIZATION_SESSION_SECONDS,
      },
    );
  }

  return response;
}
