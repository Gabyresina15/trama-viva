import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listPieces } from "@/lib/store/pieces-store";
import { stroopsToUsdcString, toCreatorSlug } from "@/lib/types/trama";

async function CreatorStorefrontInner({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const normalizedSlug = decodeURIComponent(slug).toLowerCase();
  const allPieces = await listPieces();

  const matchingPieces = allPieces.filter((p) => {
    const rawName =
      p.passport.craftMetadata.artisanMentionedName ||
      "Taller Sala Colectiva Salta";
    return toCreatorSlug(rawName) === normalizedSlug;
  });

  if (matchingPieces.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-[#D8C8B4] bg-[#FBF8F3] p-8 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#1F1916]">
            Vitrina de artesano no encontrada
          </h1>
          <p className="mt-2 text-xs text-[#6B5B4E]">
            Todavía no hay piezas activas asociadas a este perfil.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-full bg-[#A64429] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Ver catálogo general →
          </Link>
        </div>
      </div>
    );
  }

  const head = matchingPieces[0];
  const creatorName =
    head.passport.craftMetadata.artisanMentionedName ||
    "Taller Sala Colectiva Salta";
  const locality =
    head.passport.craftMetadata.localityOrRegion || "Salta, Argentina";
  const registryId = matchingPieces.find((p) => p.artisanRegistryId)?.artisanRegistryId;

  const allSupports = matchingPieces.flatMap((p) => p.supports || []);
  const artisanEarnedStroops = allSupports.reduce(
    (acc, r) => acc + BigInt(r.artisanStroops || "0"),
    BigInt(0)
  );

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8 sm:py-12">
      <section className="rounded-3xl border border-[#D8C8B4] bg-[#FBF8F3] p-6 shadow-sm sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#2B5B44]/30 bg-[#E9F2EC] px-3 py-1 text-[11px] font-semibold text-[#1E4432]">
            ✓ Vitrina verificada en Stellar Soroban
          </span>
          {registryId && (
            <span className="rounded-full border border-[#D8C8B4] bg-white px-3 py-1 font-mono text-[11px] text-[#4B3E35]">
              Registro Provincial Ley N° 7.237 · #{registryId}
            </span>
          )}
        </div>

        <h1 className="mt-4 font-serif text-4xl font-semibold text-[#1F1916] sm:text-5xl">
          {creatorName}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#8C5B3E]">{locality}</p>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#57493E]">
          Obras autenticadas con grabación oral en primera persona y liquidación
          directa en USDC sin intermediarios financieros.
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#E6DACB] pt-4 text-center sm:text-left">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#786758]">
              Piezas activas
            </p>
            <p className="font-serif text-2xl font-semibold text-[#1F1916]">
              {matchingPieces.length}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#786758]">
              Operaciones recibidas
            </p>
            <p className="font-serif text-2xl font-semibold text-[#1F1916]">
              {allSupports.length}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1E4432]">
              Generado para su mano
            </p>
            <p className="font-serif text-2xl font-semibold text-[#1E4432]">
              {stroopsToUsdcString(artisanEarnedStroops)} USDC
            </p>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-serif text-2xl font-semibold text-[#1F1916]">
            Obras de {creatorName} ({matchingPieces.length})
          </h2>
          <Link
            href="/sala"
            className="text-xs font-semibold text-[#A64429] underline"
          >
            Ir al Panel de Sala →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {matchingPieces.map((piece) => {
            const imgSrc = piece.photoFileName
              ? `/api/pieces/${piece.id}/media?kind=photo`
              : piece.photoFallbackSvg;
            return (
              <Link
                key={piece.id}
                href={`/p/${piece.id}`}
                className="group overflow-hidden rounded-3xl border border-[#D8C8B4] bg-[#FBF8F3] shadow-sm transition hover:-translate-y-0.5 hover:border-[#A64429]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#2A201B]">
                  {imgSrc && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgSrc}
                      alt={piece.passport.craftMetadata.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-[#1F1916]/80 px-2.5 py-1 font-mono text-[10px] text-[#F6F0E6]">
                    {piece.id}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-serif text-xl font-semibold text-[#1F1916] group-hover:text-[#A64429]">
                    {piece.passport.craftMetadata.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#645549]">
                    “{piece.passport.transcriptEs}”
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E6DACB] pt-2.5 text-[11px] text-[#6B5B4E]">
                    <span>
                      Reparto: {Math.round(piece.artisanBps / 100)} % autora ·{" "}
                      {Math.round(piece.salaBps / 100)} % sala
                    </span>
                    <span className="font-semibold text-[#A64429]">
                      Escuchar y pagar →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default function CreatorStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-[#6B5B4E]">
          Cargando vitrina del artesano…
        </div>
      }
    >
      <CreatorStorefrontInner params={params} />
    </Suspense>
  );
}
