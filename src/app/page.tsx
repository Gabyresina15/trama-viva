import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ExposicionExplorer } from "@/components/ExposicionExplorer";
import { listPieces } from "@/lib/store/pieces-store";

async function HomeCatalogSection() {
  await connection();
  const pieces = await listPieces();
  return <ExposicionExplorer pieces={pieces} />;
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
      {/* Hero Editorial Limpio */}
      <section className="relative overflow-hidden rounded-[2rem] border border-[#D8C8B4] bg-gradient-to-br from-[#1E1410] via-[#341F18] to-[#6E2318] p-7 text-[#FDF9F3] shadow-md sm:p-11">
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
              Cada poncho, mate, cuchillo o tejido salteño conserva la voz real
              de su creador doblada con IA para viajeros internacionales y
              sellada en <strong className="text-white">Stellar Soroban</strong>:
              liquidando en 5 segundos la parte de la Sala y custodiando el{" "}
              <strong className="text-white">85 % de la artesana</strong> sin
              intermediarios.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/p/pieza-01"
                className="inline-flex items-center justify-center rounded-full bg-[#FDF9F3] px-6 py-3.5 text-sm font-bold text-[#191411] shadow-sm transition hover:bg-[#EFE6D8]"
              >
                🎙️ Escuchar obra destacada (pieza-01) →
              </Link>
              <Link
                href="/crear"
                className="inline-flex items-center justify-center rounded-full border border-[#E6D3BF]/40 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                + Grabar nueva pieza
              </Link>
            </div>
          </div>

          {/* Tarjeta lateral sintética de impacto real */}
          <div className="rounded-3xl border border-white/15 bg-[#19120F]/70 p-5 backdrop-blur-md lg:col-span-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#86EFAC]">
                <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
                Soroban Activo · Circle USDC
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

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="font-semibold text-white">
                  1. Voz original + Doblaje IA (ES · EN · PT)
                </p>
                <p className="mt-0.5 text-[#D8C6B4]">
                  20 segundos hablados generan locución neural para turistas
                  manteniendo intacta la huella SHA-256 original.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="font-semibold text-white">
                  2. Cobro de pieza o Donación (85 % / 15 %)
                </p>
                <p className="mt-0.5 text-[#D8C6B4]">
                  Rampa para turistas sin cripto (Pix / Apple Pay) o firma
                  no-custodial directa con Freighter.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <p className="font-semibold text-white">
                  3. Custodia Soroban + Retiro con Passkey
                </p>
                <p className="mt-0.5 text-[#D8C6B4]">
                  Resguarda el ahorro del artesano sin billetera previa y abre
                  su trustline patrocinada al retirar.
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
