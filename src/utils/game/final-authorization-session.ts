import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export const FINAL_AUTHORIZATION_COOKIE = "evergreen_final_authorized";
export const FINAL_AUTHORIZATION_SESSION_SECONDS = 2 * 60 * 60;

function signingKey() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Final authorization session signing is not configured.");
  return key;
}

function sign(expiresAt: string) {
  return createHmac("sha256", signingKey())
    .update(`final-authorization:${expiresAt}`)
    .digest("hex");
}

export function createFinalAuthorizationSession() {
  const expiresAt = String(Math.floor(Date.now() / 1000) + FINAL_AUTHORIZATION_SESSION_SECONDS);
  return `${expiresAt}.${sign(expiresAt)}`;
}

export function isValidFinalAuthorizationSession(token: string | undefined) {
  if (!token || !process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  const [expiresAt, signature, extra] = token.split(".");
  if (
    extra !== undefined ||
    !expiresAt ||
    !/^\d+$/.test(expiresAt) ||
    !signature ||
    !/^[a-f0-9]{64}$/.test(signature) ||
    Number(expiresAt) <= Math.floor(Date.now() / 1000)
  ) {
    return false;
  }

  const expected = Buffer.from(sign(expiresAt), "hex");
  const actual = Buffer.from(signature, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
