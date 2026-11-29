import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  getPieceById,
  getPieceTtsBuffer,
  savePieceTtsBuffer,
} from "@/lib/store/pieces-store";

function cleanEnv(val?: string): string {
  return (val || "").trim().replace(/^["']|["']$/g, "");
}

function guessVoiceId(artisanName?: string | null): string {
  const first = (artisanName || "").trim().split(/\s+/)[0]?.toLowerCase() || "";
  const maleHints = [
    "fabricio",
    "juan",
    "carlos",
    "pedro",
    "jose",
    "josé",
    "mario",
    "miguel",
    "fernando",
    "gabriel",
    "ramon",
    "ramón",
    "hector",
    "héctor",
    "ruben",
    "rubén",
  ];
  if (maleHints.includes(first) || (first.endsWith("o") && first.length > 3)) {
    return "sal";
  }
  return "ara";
}

function buildAudioResponse(req: NextRequest, buffer: Buffer): NextResponse {
  const total = buffer.byteLength;
  const range = req.headers.get("range");
  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (match) {
      const start = parseInt(match[1], 10);
      const end = match[2]
        ? Math.min(parseInt(match[2], 10), total - 1)
        : total - 1;
      if (start < total && start <= end) {
        const chunk = buffer.subarray(start, end + 1);
        return new NextResponse(new Uint8Array(chunk), {
          status: 206,
          headers: {
            "Content-Type": "audio/mpeg",
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Accept-Ranges": "bytes",
            "Content-Length": String(chunk.byteLength),
            "Cache-Control": "public, max-age=3600",
          },
        });
      }
    }
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Length": String(total),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const langParam = req.nextUrl.searchParams.get("lang")?.toLowerCase();
  const lang: "en" | "pt" = langParam === "pt" ? "pt" : "en";

  const piece = await getPieceById(id);
  if (!piece) {
    return NextResponse.json({ error: "Pieza no encontrada" }, { status: 404 });
  }

  // 1. Si ya está cacheado en Vercel Blob / disco local, servir al instante
  const cached = await getPieceTtsBuffer(piece.id, lang);
  if (cached) {
    return buildAudioResponse(req, cached);
  }

  // 2. Generar doblaje neural con xAI Grok TTS (/v1/tts)
  const rl = checkRateLimit(req, "tts_gen", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Límite de generación TTS alcanzado. Reintentá en ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }
  const xaiKey = cleanEnv(process.env.XAI_API_KEY);
  if (!xaiKey) {
    return NextResponse.json(
      { error: "Sin clave TTS configurada" },
      { status: 503 }
    );
  }

  const text = piece.passport.translations[lang]?.trim();
  if (!text) {
    return NextResponse.json(
      { error: "Sin traducción disponible" },
      { status: 404 }
    );
  }

  const voiceId = guessVoiceId(piece.passport.craftMetadata.artisanMentionedName);

  try {
    const res = await fetch("https://api.x.ai/v1/tts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${xaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        voice_id: voiceId,
        language: lang,
      }),
      signal: AbortSignal.timeout(18000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        { error: `xAI TTS HTTP ${res.status}: ${errText.slice(0, 100)}` },
        { status: 502 }
      );
    }

    const arr = await res.arrayBuffer();
    const mp3Buffer = Buffer.from(arr);
    if (mp3Buffer.byteLength < 200) {
      return NextResponse.json(
        { error: "Audio TTS vacío" },
        { status: 502 }
      );
    }

    await savePieceTtsBuffer(piece.id, lang, mp3Buffer).catch(() => {});

    return buildAudioResponse(req, mp3Buffer);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error en TTS" },
      { status: 502 }
    );
  }
}
