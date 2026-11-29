import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { submitClientSignedSupportTx } from "@/lib/stellar";
import { appendSupportReceipt, getPieceById } from "@/lib/store/pieces-store";
import {
  PaymentKindSchema,
  PieceIdSchema,
  StellarPublicKeySchema,
  SupportReceiptRecord,
} from "@/lib/types/trama";
import { z } from "zod";

const SubmitSignedSchema = z.object({
  pieceId: PieceIdSchema,
  amountUsdc: z.number().min(0.5).max(500),
  supporterAddress: StellarPublicKeySchema,
  signedTxXdr: z.string().min(40),
  paymentKind: PaymentKindSchema.optional(),
});

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "support_submit", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Demasiadas solicitudes. Reintentá en ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = SubmitSignedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "XDR inválido" },
        { status: 400 }
      );
    }

    const piece = await getPieceById(parsed.data.pieceId);
    if (!piece) {
      return NextResponse.json({ error: "Pieza no encontrada" }, { status: 404 });
    }

    const txResult = await submitClientSignedSupportTx({
      signedTxXdr: parsed.data.signedTxXdr,
      supporterAddress: parsed.data.supporterAddress,
    });

    const totalBig =
      BigInt(txResult.artisanAmountStroops) + BigInt(txResult.salaAmountStroops);

    const receipt: SupportReceiptRecord = {
      txHash: txResult.txHash,
      pieceId: piece.id,
      createdAt: new Date().toISOString(),
      amountUsdc: parsed.data.amountUsdc,
      totalStroops: totalBig.toString(),
      artisanStroops: txResult.artisanAmountStroops,
      salaStroops: txResult.salaAmountStroops,
      heldInContractEscrow: txResult.heldInContractEscrow,
      supporterAddress: txResult.supporterAddress,
      contractId: txResult.contractId,
      passportHashHex: piece.passportHashHex,
      explorerTxUrl: txResult.explorerTxUrl,
      chainMode: "soroban_testnet",
      paymentKind: parsed.data.paymentKind || "compra",
    };

    await appendSupportReceipt(receipt);
    return NextResponse.json({ receipt }, { status: 201 });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "No se pudo confirmar la transacción firmada";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
