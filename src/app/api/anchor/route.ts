import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getArsReference } from "./ars-quote";
import { getAnchorInfo, getTransfer, operationSchema, sendWithdrawal, sessionMaxAge, startTransfer } from "./stellar-anchor";

const amountSchema = z.string().regex(/^\d{1,7}(?:\.\d{1,7})?$/).refine((amount) => Number(amount) > 0);
const input = z.object({
  operation: operationSchema,
  amount: amountSchema,
});
const sessionTransferSchema = z.object({
  operation: operationSchema,
  requestedAmount: amountSchema,
  account: z.string().regex(/^G[A-Z2-7]{55}$/),
  url: z.url().refine((value) => new URL(value).origin === "https://anchor-ref-ui-testanchor.stellar.org"),
});
const sessionCookie = "sep24-demo";
const sessionCookieOptions = { httpOnly: true, sameSite: "strict" as const, path: "/api/anchor" };
const terminalStatuses = new Set(["completed", "refunded", "expired", "error", "no_market", "too_small", "too_large"]);
const headers = { "Cache-Control": "no-store" };

function resumeTransfer(request: NextRequest) {
  const [id, token, proof, encoded] = request.cookies.get(sessionCookie)?.value.split(":") ?? [];
  if (!z.uuid().safeParse(id).success || !token || !encoded) return;
  try {
    const transfer = sessionTransferSchema.parse(JSON.parse(Buffer.from(encoded, "base64url").toString()));
    return { ...transfer, id, canSend: Boolean(proof) };
  } catch {
    return;
  }
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const quoteUsdc = request.nextUrl.searchParams.get("quoteUsdc");
  try {
    if (quoteUsdc !== null) {
      const amount = amountSchema.safeParse(quoteUsdc);
      if (!amount.success) {
        return NextResponse.json({ error: "Ingresá un monto válido en USDC." }, { status: 400, headers });
      }
      return NextResponse.json(await getArsReference(amount.data), { headers });
    }
    if (id === null) {
      return NextResponse.json({ ...await getAnchorInfo(), transfer: resumeTransfer(request) }, { headers });
    }
    if (!z.uuid().safeParse(id).success) {
      return NextResponse.json({ error: "Identificador inválido." }, { status: 400, headers });
    }
    const [sessionId, token] = request.cookies.get(sessionCookie)?.value.split(":") ?? [];
    if (id !== sessionId || !token) {
      return NextResponse.json(
        { error: "La sesión de prueba ya no está activa. Iniciá otra operación." },
        { status: 403, headers },
      );
    }
    const transaction = await getTransfer(id, token);
    const terminal = terminalStatuses.has(transaction.status);
    const response = NextResponse.json({ ...transaction, terminal }, { headers });
    if (terminal) {
      response.cookies.set(sessionCookie, "", {
        ...sessionCookieOptions, secure: request.nextUrl.protocol === "https:", maxAge: 0,
      });
    }
    return response;
  } catch {
    return NextResponse.json(
      { error: "No pudimos consultar el ancla de prueba de Stellar." }, { status: 502, headers },
    );
  }
}

export async function POST(request: NextRequest) {
  const data = input.safeParse(await request.json().catch(() => null));
  if (!data.success) {
    return NextResponse.json({ error: "Ingresá una operación y un monto válido." }, { status: 400, headers });
  }
  try {
    const transfer = await startTransfer(data.data.operation, data.data.amount);
    if (!transfer) {
      return NextResponse.json(
        { error: "La operación no está disponible o el monto está fuera del rango del ancla." },
        { status: 400, headers },
      );
    }
    const response = NextResponse.json(
      { id: transfer.id, url: transfer.url, account: transfer.account, canSend: Boolean(transfer.paymentProof) },
      { headers },
    );
    const sessionTransfer = Buffer.from(JSON.stringify({
      operation: data.data.operation, requestedAmount: data.data.amount, account: transfer.account, url: transfer.url,
    } satisfies z.infer<typeof sessionTransferSchema>)).toString("base64url");
    response.cookies.set(sessionCookie, `${transfer.id}:${transfer.token}:${transfer.paymentProof}:${sessionTransfer}`, {
      ...sessionCookieOptions,
      secure: request.nextUrl.protocol === "https:",
      maxAge: sessionMaxAge,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "No pudimos iniciar la operación en Stellar Testnet. Intentá de nuevo." },
      { status: 502, headers },
    );
  }
}

export async function PUT(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const [sessionId, token, proof] = request.cookies.get(sessionCookie)?.value.split(":") ?? [];
  if (!id || id !== sessionId || !token || !proof) {
    return NextResponse.json(
      { error: "No hay una cuenta Testnet configurada para este retiro." }, { status: 403, headers },
    );
  }
  try {
    const result = await sendWithdrawal(id, token, proof);
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status, headers });
    }
    return NextResponse.json({ hash: result.hash }, { headers });
  } catch {
    return NextResponse.json(
      { error: "No pudimos confirmar el envío. Revisá el estado o reintentá." }, { status: 502, headers },
    );
  }
}
