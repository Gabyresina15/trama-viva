import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { prepareClientSignedSupportTx } from "@/lib/stellar";
import { getPieceById } from "@/lib/store/pieces-store";
import {
  SPLIT_PRESETS,
  StellarPublicKeySchema,
  SupportRequestSchema,
  toSorobanPieceSymbol,
  usdcToStroops,
} from "@/lib/types/trama";

const PrepareSchema = SupportRequestSchema.extend({
  supporterAddress: StellarPublicKeySchema,
});

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "support_prepare", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Demasiadas solicitudes. Reintentá en ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = PrepareSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 }
      );
    }

    const piece = await getPieceById(parsed.data.pieceId);
    if (!piece) {
      return NextResponse.json({ error: "Pieza no encontrada" }, { status: 404 });
    }

    const preset = SPLIT_PRESETS[piece.splitPresetId];
    const prepared = await prepareClientSignedSupportTx({
      pieceId: toSorobanPieceSymbol(piece.id),
      supporterAddress: parsed.data.supporterAddress,
      amountStroops: usdcToStroops(parsed.data.amountUsdc),
      holdInEscrow: preset ? preset.holdArtisanInEscrowDefault : true,
    });

    return NextResponse.json(prepared);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Error preparando XDR no-custodial";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
