import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ExposicionExplorer } from "@/components/ExposicionExplorer";
import { listPieces } from "@/lib/store/pieces-store";

const FIELD_STICKER_IDS = [
  "pieza-01",
  "pieza-02",
  "pieza-03",
  "pieza-04",
  "pieza-05",
  "pieza-06",
];

async function HomeCatalogSection() {
  await connection();
  const pieces = await listPieces();
  const recordedIds = new Set(
    pieces.filter((p) => !p.isDemoSeed).map((p) => p.id)
  );

  return (
    <>
      {/* Exposición interactiva con filtros dinámicos */}
      <ExposicionExplorer pieces={pieces} />

      {/* Barra compacta de etiquetas físicas para feria / sala */}
      <section className="mt-12 rounded-3xl border border-[#DDD0BE] bg-[#FBF8F3] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8C5B3E]">
              Operación en Mostrador · Mercado Artesanal y Ferias
            </span>
            <h2 className="mt-0.5 font-serif text-2xl font-bold text-[#191411]">
              Etiquetas QR Físicas Listas para Vincular
            </h2>
            <p className="mt-0.5 text-xs text-[#6B5B4E]">
              Tocá una etiqueta libre para grabarle foto y 20 segundos de voz en el puesto, o imprimí la plancha A4.
            </p>
          </div>
          <Link
            href="/etiquetas"
            className="inline-flex items-center rounded-full border border-[#9E3520] bg-white px-4 py-2 text-xs font-semibold text-[#9E3520] transition hover:bg-[#9E3520] hover:text-white"
          >
            Imprimir plancha A4 (6 QRs) →
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {FIELD_STICKER_IDS.map((stickerId) => {
            const isRecorded = recordedIds.has(stickerId);
            return (
              <Link
                key={stickerId}
                href={isRecorded ? `/p/${stickerId}` : `/crear?id=${stickerId}`}
                className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                  isRecorded
                    ? "border-[#2B5B44]/40 bg-[#E9F2EC] text-[#1E4432] hover:border-[#2B5B44]"
                    : "border-[#D8C8B4] bg-white text-[#4B3E35] hover:border-[#9E3520] hover:text-[#9E3520]"
                }`}
              >
                <span className="font-mono">{stickerId}</span>
                <span className="text-[10px]">
                  {isRecorded ? "Activa ✓" : "+ Grabar"}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}

export default function HomePage() {
  const contractId =
    process.env.NEXT_PUBLIC_TRAMA_VIVA_CONTRACT_ID?.trim() ||
    "CDK6FDRZK5TQ544VDDXFPWXC3OEPXI2RQFA2MMASYIDVFKHG3YLSYIDR";
  const explorerBase =
    process.env.NEXT_PUBLIC_EXPLORER_BASE ||
    "https://stellar.expert/explorer/testnet";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Hero Editorial de Galería Salteña */}
      <section className="relative overflow-hidden rounded-[2rem] border border-[#D8C8B4] bg-gradient-to-br from-[#231713] via-[#352019] to-[#6E2318] p-7 text-[#FDF9F3] shadow-md sm:p-11">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E6D3BF]/25 bg-white/10 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-[#F2E3D2] backdrop-blur-xs">
              <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
              Memoria · Arte · Territorio · Salta
            </div>

            <h1 className="mt-4 font-serif text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
              La voz viva de quien lo hizo, y un pago directo a su mano.
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#EADACA] sm:text-base">
              Cada poncho, mate, cuchillo o tejido salteño guarda la voz real de
              su creador traducida con IA para viajeros del mundo y sellada en{" "}
              <strong className="text-white">Stellar Soroban</strong>: liquidando
              en 5 segundos la parte de la Sala y custodiando el{" "}
              <strong className="text-white">85 % de la artesana</strong> sin
              intermediarios.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/p/pieza-01"
                className="inline-flex items-center justify-center rounded-full bg-[#FDF9F3] px-6 py-3.5 text-sm font-bold text-[#191411] shadow-sm transition hover:bg-[#EFE6D8]"
              >
                🎙️ Escuchar pieza real grabada (pieza-01) →
              </Link>
              <Link
                href="/crear"
                className="inline-flex items-center justify-center rounded-full border border-[#E6D3BF]/40 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                + Vincular nueva artesanía
              </Link>
              <Link
                href="/sala"
                className="inline-flex items-center justify-center rounded-full border border-[#E6D3BF]/30 px-5 py-3.5 text-xs font-semibold text-[#F2E3D2] transition hover:border-white hover:text-white"
              >
                Abrir Panel de Sala y CRUD
              </Link>
            </div>
          </div>

          {/* Tarjeta lateral de arquitectura verificable */}
          <div className="rounded-3xl border border-white/15 bg-[#19120F]/70 p-5 backdrop-blur-md lg:col-span-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#86EFAC]">
                <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
                Soroban Testnet Activo
              </span>
              <a
                href={`${explorerBase}/contract/${contractId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[11px] text-[#E6D3BF] underline hover:text-white"
              >
                {contractId.slice(0, 6)}…{contractId.slice(-6)} ↗
              </a>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="font-semibold text-white">
                  1. Voz original + Doblaje IA (ES · EN · PT)
                </p>
                <p className="mt-0.5 text-[#D8C6B4]">
                  20 segundos hablados en el taller generan subtítulos y locución
                  neural para turistas sin perder la huella SHA-256 original.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="font-semibold text-white">
                  2. Cobro en mostrador o Donación (Circle USDC)
                </p>
                <p className="mt-0.5 text-[#D8C6B4]">
                  Evita el ~10,9 % de tarjetas extranjeras y habilita aportes
                  post-venta cuando la artesanía se entrega como regalo.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="font-semibold text-white">
                  3. Custodia Soroban para artesanas sin trustline
                </p>
                <p className="mt-0.5 text-[#D8C6B4]">
                  El contrato resguarda su 85 % y patrocina la apertura de
                  reserva cuando decide retirar desde su celular.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="mt-10 rounded-3xl border border-[#DDD0BE] bg-[#FBF8F3] p-10 text-center text-sm text-[#786758]">
            Cargando exposición de artesanías salteñas…
          </div>
        }
      >
        <HomeCatalogSection />
      </Suspense>
    </div>
  );
}
