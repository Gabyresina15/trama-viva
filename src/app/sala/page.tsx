"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { QrCodeSvg } from "@/components/QrCodeSvg";
import {
  DEMO_ACCOUNTS,
  DemoAccount,
  getStoredDemoAccount,
  setStoredDemoRole,
} from "@/lib/auth/demo-auth";
import {
  CraftCategory,
  PieceRecord,
  stroopsToUsdcString,
  toCreatorSlug,
} from "@/lib/types/trama";

const PRODUCTION_BASE_URL = "https://trama-viva-cjwf.vercel.app";

interface PendingStatus {
  artisanAddress: string;
  contractId: string;
  pendingStroops: string;
  pendingUsdcFormatted: string;
  chainMode: "soroban_testnet" | "preview_local";
}

interface EditDraft {
  title: string;
  suggestedPriceUsdc: string;
  artisanMentionedName: string;
  artisanRegistryId: string;
  localityOrRegion: string;
  category: CraftCategory;
  technique: string;
  materialsCsv: string;
  estimatedMakingTime: string;
  transcriptEs: string;
  en: string;
  pt: string;
}

const CATEGORIES: Array<{ id: CraftCategory; label: string }> = [
  { id: "textil", label: "Textil / Telar" },
  { id: "ceramica", label: "Cerámica" },
  { id: "cesteria", label: "Cestería / Chaguar" },
  { id: "plateria", label: "Platería / Metal" },
  { id: "madera", label: "Madera" },
  { id: "otro", label: "Otro oficio" },
];

export default function SalaDashboardPage() {
  const [pieces, setPieces] = useState<PieceRecord[]>([]);
  const [escrowStatus, setEscrowStatus] = useState<PendingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [qrModalPiece, setQrModalPiece] = useState<PieceRecord | null>(null);
  const [qrCopied, setQrCopied] = useState(false);
  const [demoAccount, setDemoAccount] = useState<DemoAccount | null>(null);

  async function reloadAll() {
    setLoading(true);
    try {
      const [piecesRes, claimRes] = await Promise.all([
        fetch("/api/pieces", { cache: "no-store" }),
        fetch("/api/claim", { cache: "no-store" }),
      ]);
      const piecesJson = (await piecesRes.json()) as { pieces?: PieceRecord[] };
      const claimJson = (await claimRes.json()) as { status?: PendingStatus };
      if (piecesJson.pieces) setPieces(piecesJson.pieces);
      if (claimJson.status) setEscrowStatus(claimJson.status);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const syncAuth = () => setDemoAccount(getStoredDemoAccount());
    const authTimer = window.setTimeout(syncAuth, 0);
    window.addEventListener("trama-auth-change", syncAuth);
    Promise.all([
      fetch("/api/pieces", { cache: "no-store" }).then(
        (r) => r.json() as Promise<{ pieces?: PieceRecord[] }>
      ),
      fetch("/api/claim", { cache: "no-store" }).then(
        (r) => r.json() as Promise<{ status?: PendingStatus }>
      ),
    ])
      .then(([piecesJson, claimJson]) => {
        if (!active) return;
        if (piecesJson.pieces) setPieces(piecesJson.pieces);
        if (claimJson.status) setEscrowStatus(claimJson.status);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      window.clearTimeout(authTimer);
      window.removeEventListener("trama-auth-change", syncAuth);
    };
  }, []);

  function startEditing(piece: PieceRecord) {
    setErrorMsg(null);
    setFeedback(null);
    setEditingId(piece.id);
    setDraft({
      title: piece.passport.craftMetadata.title,
      suggestedPriceUsdc: piece.suggestedPriceUsdc
        ? String(piece.suggestedPriceUsdc)
        : "18",
      artisanMentionedName:
        piece.passport.craftMetadata.artisanMentionedName || "",
      artisanRegistryId: piece.artisanRegistryId || "",
      localityOrRegion: piece.passport.craftMetadata.localityOrRegion || "",
      category: piece.passport.craftMetadata.category,
      technique: piece.passport.craftMetadata.technique || "",
      materialsCsv: piece.passport.craftMetadata.materials.join(", "),
      estimatedMakingTime:
        piece.passport.craftMetadata.estimatedMakingTime || "",
      transcriptEs: piece.passport.transcriptEs,
      en: piece.passport.translations.en,
      pt: piece.passport.translations.pt,
    });
  }

  async function handleSaveEdit(pieceId: string) {
    if (!draft) return;
    setBusyId(pieceId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const materials = draft.materialsCsv
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
        .slice(0, 8);

      const parsedPrice = Number(draft.suggestedPriceUsdc.replace(",", "."));
      const suggestedPriceUsdc =
        Number.isFinite(parsedPrice) && parsedPrice >= 1 && parsedPrice <= 500
          ? Math.round(parsedPrice * 100) / 100
          : null;

      const res = await fetch(`/api/pieces/${encodeURIComponent(pieceId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title.trim(),
          suggestedPriceUsdc,
          artisanMentionedName: draft.artisanMentionedName.trim() || null,
          artisanRegistryId: draft.artisanRegistryId.trim() || null,
          localityOrRegion: draft.localityOrRegion.trim() || null,
          category: draft.category,
          technique: draft.technique.trim() || null,
          materials,
          estimatedMakingTime: draft.estimatedMakingTime.trim() || null,
          transcriptEs: draft.transcriptEs.trim(),
          en: draft.en.trim(),
          pt: draft.pt.trim(),
        }),
      });
      const json = (await res.json()) as { piece?: PieceRecord; error?: string };
      if (!res.ok || !json.piece) {
        throw new Error(json.error || "No se pudo guardar la edición");
      }
      setEditingId(null);
      setDraft(null);
      setFeedback(`Ficha ${pieceId} actualizada (el sello SHA-256 del audio en Soroban permanece intacto).`);
      await reloadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReprocess(pieceId: string) {
    setBusyId(pieceId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/pieces/${encodeURIComponent(pieceId)}/reprocess`,
        { method: "POST" }
      );
      const json = (await res.json()) as {
        piece?: PieceRecord;
        error?: string;
      };
      if (!res.ok || !json.piece) {
        throw new Error(json.error || "No se pudo reprocesar con Grok");
      }
      setFeedback(
        `Pieza ${pieceId} reprocesada con IA (${json.piece.aiSource}) y verificada en Soroban.`
      );
      await reloadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error reprocesando");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(pieceId: string) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `¿Eliminar la grabación de "${pieceId}" del catálogo de la sala?`
      )
    ) {
      return;
    }
    setBusyId(pieceId);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const res = await fetch(`/api/pieces/${encodeURIComponent(pieceId)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "No se pudo eliminar la pieza");
      }
      setFeedback(`Etiqueta ${pieceId} liberada correctamente.`);
      await reloadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error al eliminar");
    } finally {
      setBusyId(null);
    }
  }

  // Cálculo de analítica en vivo sobre todas las piezas y recibos
  const allReceipts = pieces.flatMap((p) => p.supports || []);
  const totalStroopsAll = allReceipts.reduce(
    (acc, r) => acc + BigInt(r.totalStroops || "0"),
    BigInt(0)
  );
  const salaStroopsAll = allReceipts.reduce(
    (acc, r) => acc + BigInt(r.salaStroops || "0"),
    BigInt(0)
  );
  const artisanStroopsAll = allReceipts.reduce(
    (acc, r) => acc + BigInt(r.artisanStroops || "0"),
    BigInt(0)
  );

  const rankedPieces = [...pieces]
    .map((p) => {
      const totalPieceStroops = (p.supports || []).reduce(
        (acc, r) => acc + BigInt(r.totalStroops || "0"),
        BigInt(0)
      );
      return {
        piece: p,
        count: p.supports?.length || 0,
        totalStroops: totalPieceStroops,
        totalUsdc: stroopsToUsdcString(totalPieceStroops),
      };
    })
    .sort((a, b) => {
      if (a.totalStroops !== b.totalStroops) {
        return a.totalStroops < b.totalStroops ? 1 : -1;
      }
      return b.count - a.count;
    });

  // Agrupación de vendedores / artesanos para vitrinas individuales
  const creatorsMap = new Map<
    string,
    { name: string; slug: string; locality: string; piecesCount: number; supportsCount: number }
  >();
  for (const p of pieces) {
    const rawName =
      p.passport.craftMetadata.artisanMentionedName ||
      "Taller Sala Colectiva Salta";
    const slug = toCreatorSlug(rawName);
    const prev = creatorsMap.get(slug);
    creatorsMap.set(slug, {
      name: rawName,
      slug,
      locality: p.passport.craftMetadata.localityOrRegion || "Salta",
      piecesCount: (prev?.piecesCount || 0) + 1,
      supportsCount: (prev?.supportsCount || 0) + (p.supports?.length || 0),
    });
  }
  const creators = Array.from(creatorsMap.values());

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      {/* Encabezado + Sesión Demo 1 clic */}
      <section className="rounded-3xl border border-[#D8C8B4] bg-[#FBF8F3] p-6 shadow-sm sm:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E3D6C5] bg-white px-4 py-2.5 text-xs">
          {demoAccount?.role === "sala" ? (
            <>
              <span className="font-semibold text-[#1E4432]">
                ✓ Sesión activa: {demoAccount.personOrEntity} ({demoAccount.email})
              </span>
              <Link
                href="/login"
                className="font-semibold text-[#A64429] underline"
              >
                Cambiar cuenta →
              </Link>
            </>
          ) : (
            <>
              <span className="text-[#57493E]">
                Demo Jurado · Credenciales de Sala listas:
              </span>
              <button
                type="button"
                onClick={() => setStoredDemoRole("sala")}
                className="cursor-pointer rounded-full bg-[#1F1916] px-3.5 py-1.5 font-semibold text-white hover:bg-[#382E28]"
              >
                Ingresar 1 clic como {DEMO_ACCOUNTS.sala.personOrEntity} →
              </button>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D8C8B4] bg-[#EFE6D8] px-3 py-1 text-[11px] font-medium uppercase tracking-[0.15em] text-[#6E5B4B]">
            <span className="h-2 w-2 rounded-full bg-[#2B6B4F]" />
            Gestión de Asociación / Cooperativa · CRUD & Analítica
          </span>
          <span className="font-mono text-[11px] text-[#786758]">
            Demo Testnet abierta (Mainnet: Passkeys WebAuthn por rol)
          </span>
        </div>

        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#1F1916] sm:text-4xl">
          Panel de Sala, Ventas y Catálogo Vivo
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#57493E]">
          Diseñado para presidentes de asociaciones del{" "}
          <strong>Mercado Artesanal de Salta</strong> y coordinadores de feria:
          rendición automática 85/15 sin planillas manuales, ranking de obras más
          demandadas, vitrinas por artesano y edición curatorial de etiquetas.
        </p>

        {/* Cambio rápido de vista por rol (reemplaza login bloqueante en Testnet) */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E6DACB] pt-4 text-xs">
          <span className="self-center font-semibold text-[#6B5B4E]">
            Probar rol en 1 clic:
          </span>
          <span className="rounded-full bg-[#1F1916] px-3.5 py-1.5 font-semibold text-white">
            1. Presidencia / Sala (Actual)
          </span>
          <Link
            href="/artesana"
            className="rounded-full border border-[#CBB8A1] bg-white px-3.5 py-1.5 font-medium text-[#2E241E] hover:border-[#A64429]"
          >
            2. Billetera de Artesana (Retiro claim) →
          </Link>
          <Link
            href="/crear"
            className="rounded-full border border-[#CBB8A1] bg-white px-3.5 py-1.5 font-medium text-[#2E241E] hover:border-[#A64429]"
          >
            3. Vendedor en Puesto (+ Grabar) →
          </Link>
          <Link
            href="/etiquetas"
            className="rounded-full border border-[#CBB8A1] bg-white px-3.5 py-1.5 font-medium text-[#2E241E] hover:border-[#A64429]"
          >
            4. Imprimir Plancha QR A4 →
          </Link>
        </div>
      </section>

      {/* 4 KPIs de Ventas y Custodia */}
      <section className="grid gap-3.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#DED2C2] bg-[#FBF8F3] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#786758]">
            Volumen procesado
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-[#1F1916]">
            {loading ? "…" : `${stroopsToUsdcString(totalStroopsAll)} USDC`}
          </p>
          <p className="mt-1 text-[11px] text-[#6B5B4E]">
            {allReceipts.length} operaciones registradas
          </p>
        </div>

        <div className="rounded-2xl border border-[#2B5B44]/30 bg-[#EBF4EE] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E4432]">
            85 % Artesanas (Directo)
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-[#1E4432]">
            {loading ? "…" : `${stroopsToUsdcString(artisanStroopsAll)} USDC`}
          </p>
          <p className="mt-1 text-[11px] text-[#2B5B44]">
            Hoy en contrato: {escrowStatus?.pendingUsdcFormatted || "0.00"} USDC
          </p>
        </div>

        <div className="rounded-2xl border border-[#C87A3E]/35 bg-[#FAF1E6] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A5229]">
            15 % Sala / Asociación
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-[#8A5229]">
            {loading ? "…" : `${stroopsToUsdcString(salaStroopsAll)} USDC`}
          </p>
          <p className="mt-1 text-[11px] text-[#785032]">
            Liquidado en el acto para sostén del local
          </p>
        </div>

        <div className="rounded-2xl border border-[#DED2C2] bg-[#FBF8F3] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#786758]">
            Piezas y Creadores
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-[#1F1916]">
            {loading ? "…" : `${pieces.length} piezas`}
          </p>
          <p className="mt-1 text-[11px] text-[#6B5B4E]">
            {creators.length} vitrinas de artesanos activas
          </p>
        </div>
      </section>

      {/* Ranking de Más Vendidas / Destacadas + Vitrinas por Vendedor */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-[#DED2C2] bg-[#FBF8F3] p-5">
          <h2 className="font-serif text-2xl font-semibold text-[#1F1916]">
            Piezas más demandadas
          </h2>
          <p className="mt-0.5 text-xs text-[#6B5B4E]">
            Ranking por monto en USDC y cantidad de operaciones
          </p>
          <div className="mt-4 space-y-2.5">
            {rankedPieces.slice(0, 4).map((item, idx) => (
              <div
                key={item.piece.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6DACB] bg-white px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#1F1916]">
                    #{idx + 1} · {item.piece.passport.craftMetadata.title}
                  </p>
                  <p className="font-mono text-[11px] text-[#786758]">
                    {item.piece.id} · {item.count} cobro(s)
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-[#1E4432]">
                    {item.totalUsdc} USDC
                  </p>
                  <div className="mt-0.5 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setQrCopied(false);
                        setQrModalPiece(item.piece);
                      }}
                      className="cursor-pointer text-[11px] font-semibold text-[#A64429] underline"
                    >
                      Mostrar QR
                    </button>
                    <Link
                      href={`/p/${item.piece.id}`}
                      className="text-[11px] font-medium text-[#57493E] underline"
                    >
                      Ficha →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#DED2C2] bg-[#FBF8F3] p-5">
          <h2 className="font-serif text-2xl font-semibold text-[#1F1916]">
            Padrón y vitrinas por artesano/a
          </h2>
          <p className="mt-0.5 text-xs text-[#6B5B4E]">
            Cada productor tiene su propia página pública con todas sus obras
          </p>
          <div className="mt-4 space-y-2.5">
            {creators.map((c) => (
              <div
                key={c.slug}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6DACB] bg-white px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#1F1916]">
                    {c.name}
                  </p>
                  <p className="truncate text-[11px] text-[#786758]">
                    {c.locality} · {c.piecesCount} pieza(s) · {c.supportsCount} apoyo(s)
                  </p>
                </div>
                <Link
                  href={`/creador/${c.slug}`}
                  className="shrink-0 rounded-full border border-[#A64429]/40 bg-[#FDF9F3] px-3 py-1.5 text-[11px] font-semibold text-[#A64429] transition hover:bg-[#A64429] hover:text-white"
                >
                  Abrir vitrina →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modal real para ver/escanear/copiar el código QR de una pieza sin salir del Panel */}
      {qrModalPiece && (
        <section className="rounded-3xl border-2 border-[#A64429] bg-white p-6 text-center shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-left">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#A64429]">
                Etiqueta QR Lista para Escanear · {qrModalPiece.id}
              </span>
              <h3 className="font-serif text-2xl font-semibold text-[#1F1916]">
                {qrModalPiece.passport.craftMetadata.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setQrModalPiece(null)}
              className="cursor-pointer rounded-full border border-[#D8C8B4] px-3.5 py-1.5 text-xs font-semibold text-[#2E241E] hover:border-[#1F1916]"
            >
              Cerrar QR ✕
            </button>
          </div>

          <div className="my-4 inline-flex flex-col items-center rounded-2xl border-2 border-dashed border-[#BFA992] bg-[#FBF8F3] px-6 py-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#8C5B3E]">
              TRAMA VIVA · SALTA
            </span>
            <div className="my-2.5 rounded-xl border border-[#DED2C2] bg-white p-2.5">
              <QrCodeSvg
                value={`${PRODUCTION_BASE_URL}/p/${qrModalPiece.id}`}
                margin={2}
                errorCorrectionLevel="M"
                fgColor="#1F1916"
                bgColor="#FFFFFF"
                title={`Código QR para ${qrModalPiece.id}`}
                className="h-48 w-48"
              />
            </div>
            <span className="font-mono text-xs font-semibold text-[#1F1916]">
              {qrModalPiece.id}
            </span>
          </div>

          <p className="font-mono text-xs text-[#5B4C40]">
            {PRODUCTION_BASE_URL}/p/{qrModalPiece.id}
          </p>

          <div className="mt-4 flex flex-wrap justify-center gap-2.5 text-xs">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(
                  `${PRODUCTION_BASE_URL}/p/${qrModalPiece.id}`
                );
                setQrCopied(true);
              }}
              className="cursor-pointer rounded-full bg-[#A64429] px-4 py-2 font-semibold text-white hover:bg-[#8C361E]"
            >
              {qrCopied ? "✓ Enlace QR copiado" : "Copiar enlace del QR"}
            </button>
            <Link
              href="/etiquetas"
              className="rounded-full border border-[#CBB8A1] bg-[#FBF8F3] px-4 py-2 font-semibold text-[#2E241E] hover:border-[#A64429]"
            >
              Imprimir en plancha A4 →
            </Link>
            <Link
              href={`/p/${qrModalPiece.id}`}
              className="rounded-full border border-[#1F1916] px-4 py-2 font-semibold text-[#1F1916] hover:bg-[#1F1916] hover:text-white"
            >
              Abrir ficha del comprador →
            </Link>
          </div>
        </section>
      )}

      {/* Mensajes de estado CRUD */}
      {feedback && (
        <div
          role="status"
          className="rounded-2xl border border-[#2B5B44]/40 bg-[#EBF4EE] p-4 text-xs font-medium text-[#1E4432]"
        >
          ✓ {feedback}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-[#C94A38]/40 bg-[#FDF0ED] p-4 text-xs font-medium text-[#8E2B1D]"
        >
          {errorMsg}
        </div>
      )}

      {/* Gestión CRUD de todas las piezas */}
      <section className="rounded-3xl border border-[#DED2C2] bg-[#FBF8F3] p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1F1916]">
              Inventario de etiquetas QR (Editar · Reprocesar IA · Eliminar)
            </h2>
            <p className="mt-0.5 text-xs text-[#6B5B4E]">
              Editar textos o traducciones conserva intacta la huella SHA-256 del audio original sellada en Soroban.
            </p>
          </div>
          <Link
            href="/crear"
            className="rounded-full bg-[#A64429] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8C361E]"
          >
            + Vincular nueva pieza
          </Link>
        </div>

        <div className="mt-5 space-y-4">
          {pieces.map((piece) => {
            const isEditing = editingId === piece.id && draft !== null;
            const isBusy = busyId === piece.id;

            return (
              <article
                key={piece.id}
                className="rounded-2xl border border-[#DFD2C0] bg-white p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#1F1916] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                        {piece.id}
                      </span>
                      <span className="rounded-full bg-[#EFE6D8] px-2.5 py-0.5 text-[11px] font-medium text-[#5B4C40]">
                        IA: {piece.aiSource}
                      </span>
                      <span className="rounded-full bg-[#E9F2EC] px-2.5 py-0.5 text-[11px] font-medium text-[#1E4432]">
                        {piece.chainMode === "soroban_testnet"
                          ? "Soroban Testnet ✓"
                          : "Preview local"}
                      </span>
                      {piece.artisanRegistryId && (
                        <span className="rounded-full border border-[#CBB8A1] px-2.5 py-0.5 font-mono text-[10px] text-[#4B3E35]">
                          Ley 7.237 #{piece.artisanRegistryId}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-serif text-xl font-semibold text-[#1F1916]">
                      {piece.passport.craftMetadata.title}
                    </h3>
                    <p className="text-xs text-[#6B5B4E]">
                      Autor/a:{" "}
                      <strong>
                        {piece.passport.craftMetadata.artisanMentionedName ||
                          "Sin especificar"}
                      </strong>{" "}
                      · Origen:{" "}
                      {piece.passport.craftMetadata.localityOrRegion || "Salta"} ·
                      Reparto: {Math.round(piece.artisanBps / 100)} % /{" "}
                      {Math.round(piece.salaBps / 100)} %
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-xs italic text-[#4B3E35]">
                      “{piece.passport.transcriptEs}”
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setQrCopied(false);
                        setQrModalPiece(piece);
                      }}
                      className="cursor-pointer rounded-full border border-[#1F1916] bg-[#FBF8F3] px-3 py-1.5 font-semibold text-[#1F1916] hover:bg-[#1F1916] hover:text-white"
                    >
                      📱 Ver QR
                    </button>
                    <Link
                      href={`/p/${piece.id}`}
                      className="rounded-full border border-[#D8C8B4] px-3 py-1.5 font-medium text-[#2E241E] hover:border-[#1F1916]"
                    >
                      Abrir ficha
                    </Link>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        isEditing ? setEditingId(null) : startEditing(piece)
                      }
                      className="cursor-pointer rounded-full border border-[#A64429] px-3 py-1.5 font-semibold text-[#A64429] hover:bg-[#A64429] hover:text-white disabled:opacity-50"
                    >
                      {isEditing ? "Cerrar edición" : "Editar ficha"}
                    </button>
                    {!piece.isDemoSeed && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReprocess(piece.id)}
                        className="cursor-pointer rounded-full border border-[#2B5B44] bg-[#EBF4EE] px-3 py-1.5 font-semibold text-[#1E4432] hover:bg-[#2B5B44] hover:text-white disabled:opacity-50"
                      >
                        {isBusy ? "Procesando…" : "Reprocesar Grok"}
                      </button>
                    )}
                    {!piece.isDemoSeed && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(piece.id)}
                        className="cursor-pointer rounded-full border border-[#C94A38]/50 bg-[#FDF0ED] px-3 py-1.5 font-semibold text-[#8E2B1D] hover:bg-[#C94A38] hover:text-white disabled:opacity-50"
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>

                {isEditing && draft && (
                  <div className="mt-4 space-y-3 border-t border-[#EAE0D2] pt-4 text-xs">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Título de la obra
                        </span>
                        <input
                          type="text"
                          value={draft.title}
                          onChange={(e) =>
                            setDraft({ ...draft, title: e.target.value })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Precio sugerido en mostrador (USDC)
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={500}
                          step="0.5"
                          value={draft.suggestedPriceUsdc}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              suggestedPriceUsdc: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2 font-mono"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Artesano/a creador/a
                        </span>
                        <input
                          type="text"
                          value={draft.artisanMentionedName}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              artisanMentionedName: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          N.º Carnet Registro Prov. (Ley 7.237)
                        </span>
                        <input
                          type="text"
                          value={draft.artisanRegistryId}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              artisanRegistryId: e.target.value,
                            })
                          }
                          placeholder="Ej. SAL-1042"
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Localidad / Paraje
                        </span>
                        <input
                          type="text"
                          value={draft.localityOrRegion}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              localityOrRegion: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Rubro
                        </span>
                        <select
                          value={draft.category}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              category: e.target.value as CraftCategory,
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] bg-white px-3 py-2"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Técnica artesanal
                        </span>
                        <input
                          type="text"
                          value={draft.technique}
                          onChange={(e) =>
                            setDraft({ ...draft, technique: e.target.value })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Materiales (separados por coma)
                        </span>
                        <input
                          type="text"
                          value={draft.materialsCsv}
                          onChange={(e) =>
                            setDraft({ ...draft, materialsCsv: e.target.value })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Tiempo estimado de labor
                        </span>
                        <input
                          type="text"
                          value={draft.estimatedMakingTime}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              estimatedMakingTime: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className="font-semibold text-[#4B3E35]">
                        Relato en Español (ES)
                      </span>
                      <textarea
                        rows={2}
                        value={draft.transcriptEs}
                        onChange={(e) =>
                          setDraft({ ...draft, transcriptEs: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                      />
                    </label>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Traducción Inglés (EN)
                        </span>
                        <textarea
                          rows={2}
                          value={draft.en}
                          onChange={(e) =>
                            setDraft({ ...draft, en: e.target.value })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                        />
                      </label>
                      <label className="block">
                        <span className="font-semibold text-[#4B3E35]">
                          Traducción Portugués (PT)
                        </span>
                        <textarea
                          rows={2}
                          value={draft.pt}
                          onChange={(e) =>
                            setDraft({ ...draft, pt: e.target.value })
                          }
                          className="mt-1 w-full rounded-xl border border-[#CBB8A1] px-3 py-2"
                        />
                      </label>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-full border border-[#CBB8A1] px-4 py-2 font-medium text-[#4B3E35]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSaveEdit(piece.id)}
                        className="cursor-pointer rounded-full bg-[#2B5B44] px-5 py-2 font-semibold text-white hover:bg-[#1E4432] disabled:opacity-50"
                      >
                        Guardar cambios en ficha
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
