import { NextRequest, NextResponse } from "next/server";
import { DEMO_ACCOUNTS, DemoRole } from "@/lib/auth/demo-auth";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from "@/lib/security/session";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  return NextResponse.json({
    authenticated: Boolean(session),
    session,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      role?: DemoRole;
      email?: string;
      password?: string;
    };

    let matched = body.role ? DEMO_ACCOUNTS[body.role] : undefined;
    if (!matched && body.email) {
      matched = Object.values(DEMO_ACCOUNTS).find(
        (acc) => acc.email.toLowerCase() === body.email?.trim().toLowerCase()
      );
    }
    if (!matched) matched = DEMO_ACCOUNTS.sala;

    const token = signSessionToken({
      role: matched.role,
      email: matched.email,
      exp: Date.now() + 7 * 24 * 3600 * 1000,
    });

    const res = NextResponse.json({
      ok: true,
      role: matched.role,
      email: matched.email,
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 3600,
    });

    return res;
  } catch {
    return NextResponse.json(
      { error: "No se pudo iniciar la sesión segura" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
