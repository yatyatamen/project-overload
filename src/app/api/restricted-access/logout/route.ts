import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";

export async function POST() {
  const cookieStore = await cookies();
  const guardianToken = cookieStore.get("guardian_access")?.value;
  const playerToken = cookieStore.get("x1x2_access")?.value;
  const validGuardianToken = Boolean(guardianToken && /^[a-f0-9]{64}$/.test(guardianToken));
  const validPlayerToken = Boolean(playerToken && /^[a-f0-9]{64}$/.test(playerToken));
  let revokeError = false;

  if (validGuardianToken || validPlayerToken) {
    const admin = createAdminClient();
    if (guardianToken && /^[a-f0-9]{64}$/.test(guardianToken)) {
      const guardianHash = createHash("sha256").update(guardianToken).digest("hex");
      const { error } = await admin
        .from("guardian_access_sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("token_hash", guardianHash)
        .is("revoked_at", null);
      if (error) revokeError = true;
    }
    if (playerToken && /^[a-f0-9]{64}$/.test(playerToken)) {
      const playerHash = createHash("sha256").update(playerToken).digest("hex");
      const { error } = await admin
        .from("secret_access_sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("token_hash", playerHash)
        .is("revoked_at", null);
      if (error) revokeError = true;
    }
  }

  const response = NextResponse.json(
    revokeError ? { error: "Access could not be fully revoked." } : { ok: true },
    {
      status: revokeError ? 503 : 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
  for (const name of ["guardian_access", "x1x2_access"]) {
    response.cookies.set(name, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 0,
    });
  }
  return response;
}
