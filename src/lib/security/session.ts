import crypto from "node:crypto";
import { DemoRole } from "@/lib/auth/demo-auth";

export const SESSION_COOKIE_NAME = "trama_viva_session";

function getSigningSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET?.trim() ||
    process.env.SALA_SECRET_KEY?.trim() ||
    "trama-viva-dev-hmac-secret-2026"
  );
}

export interface SignedSessionPayload {
  role: DemoRole;
  email: string;
  exp: number;
}

export function signSessionToken(payload: SignedSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token?: string | null
): SignedSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (
    sigBuf.byteLength !== expBuf.byteLength ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SignedSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}
