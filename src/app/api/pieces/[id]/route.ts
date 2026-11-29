import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/security/session";
import {
  deletePieceById,
  getPieceById,
  updatePieceMetadata,
} from "@/lib/store/pieces-store";
import { PieceMetadataPatchSchema } from "@/lib/types/trama";

function isWriteAuthorized(req: NextRequest): boolean {
  const enforceStrict =
    process.env.STELLAR_NETWORK === "mainnet" ||
    process.env.ENFORCE_STRICT_AUTH === "true";
  if (!enforceStrict) return true;
  const session = verifySessionToken(
    req.cookies.get(SESSION_COOKIE_NAME)?.value
  );
  return Boolean(session && (session.role === "sala" || session.role === "mostrador"));
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const piece = await getPieceById(id);
  if (!piece) {
    return NextResponse.json(
      { error: `La etiqueta "${id}" todavía no tiene una historia grabada.` },
      { status: 404 }
    );
  }
  return NextResponse.json({ piece });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(req, "piece_patch", 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Límite excedido" }, { status: 429 });
  }
  if (!isWriteAuthorized(req)) {
    return NextResponse.json(
      { error: "Sesión firmada de Sala requerida en Mainnet" },
      { status: 401 }
    );
  }
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = PieceMetadataPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const updated = await updatePieceMetadata(id, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { error: `No existe la pieza "${id}".` },
        { status: 404 }
      );
    }
    return NextResponse.json({ piece: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo actualizar la pieza";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const rl = checkRateLimit(req, "piece_delete", 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Límite excedido" }, { status: 429 });
  }
  if (!isWriteAuthorized(req)) {
    return NextResponse.json(
      { error: "Sesión firmada de Sala requerida en Mainnet" },
      { status: 401 }
    );
  }
  try {
    const { id } = await context.params;
    const deleted = await deletePieceById(id);
    if (!deleted) {
      return NextResponse.json(
        { error: `No se encontró una pieza grabada con ID "${id}".` },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo eliminar la pieza";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
