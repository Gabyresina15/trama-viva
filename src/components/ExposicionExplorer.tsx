"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  PIECE_SUBCATEGORIES,
  PieceRecord,
  PieceSubcategory,
  detectPieceSubcategory,
} from "@/lib/types/trama";

type SortOption = "featured" | "recent" | "price_asc" | "price_desc";

export function ExposicionExplorer({ pieces }: { pieces: PieceRecord[] }) {
  const [selectedSubcat, setSelectedSubcat] = useState<
    "all" | "real_only" | PieceSubcategory
  >("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("featured");

  // Conteo dinámico dependiendo exactamente de las piezas que existan en el catálogo
  const countsBySubcat = useMemo(() => {
    const map = new Map<PieceSubcategory, number>();
    for (const p of pieces) {
      const sub = detectPieceSubcategory(p);
      map.set(sub, (map.get(sub) || 0) + 1);
    }
    return map;
  }, [pieces]);

  const availableCategories = useMemo(
    () =>
      PIECE_SUBCATEGORIES.filter((cat) => (countsBySubcat.get(cat.id) || 0) > 0),
    [countsBySubcat]
  );

  const realCount = useMemo(
    () => pieces.filter((p) => !p.isDemoSeed).length,
    [pieces]
  );

  const filteredPieces = useMemo(() => {
    const normalizedQuery = query
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    const matches = pieces.filter((piece) => {
      if (selectedSubcat === "real_only" && piece.isDemoSeed) return false;
      if (
        selectedSubcat !== "all" &&
        selectedSubcat !== "real_only" &&
        detectPieceSubcategory(piece) !== selectedSubcat
      ) {
        return false;
      }

      if (!normalizedQuery) return true;

      const searchable = [
        piece.id,
        piece.passport.craftMetadata.title,
        piece.passport.craftMetadata.artisanMentionedName || "",
        piece.passport.craftMetadata.localityOrRegion || "",
        piece.passport.craftMetadata.materials.join(" "),
        piece.passport.craftMetadata.technique || "",
        piece.passport.transcriptEs,
      ]
        .join(" ")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

      return searchable.includes(normalizedQuery);
    });

    return matches.sort((a, b) => {
      const priceA = a.suggestedPriceUsdc || 18;
      const priceB = b.suggestedPriceUsdc || 18;

      if (sortBy === "price_asc") return priceA - priceB;
      if (sortBy === "price_desc") return priceB - priceA;
      if (sortBy === "recent") {
        return a.createdAt < b.createdAt ? 1 : -1;
      }

      // "featured": primero piezas reales grabadas con voz, luego por cantidad de operaciones y fecha
      const aReal = !a.isDemoSeed ? 1 : 0;
      const bReal = !b.isDemoSeed ? 1 : 0;
      if (aReal !== bReal) return bReal - aReal;
      const aSupp = a.supports?.length || 0;
      const bSupp = b.supports?.length || 0;
      if (aSupp !== bSupp) return bSupp - aSupp;
      return a.createdAt < b.createdAt ? 1 : -1;
    });
  }, [pieces, selectedSubcat, query, sortBy]);

  return (
    <section aria-labelledby="exposicion-heading" className="mt-10">
      {/* Cabecera de Exposición + Buscador y Orden */}
      <div className="rounded-3xl border border-[#DDD0BE] bg-[#FBF8F3] p-5 shadow-xs sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E3520]">
              Catálogo Curado · Valles, Puna y Capital
            </span>
            <h2
              id="exposicion-heading"
              className="mt-1 font-serif text-3xl font-bold text-[#191411] sm:text-4xl"
            >
              Exposición de Piezas con Voz Viva
            </h2>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar mate, poncho, alpaca, autor…"
                className="w-full rounded-full border border-[#D4C4B0] bg-white py-2 pr-4 pl-4 text-xs text-[#191411] placeholder:text-[#8A7968] focus:border-[#9E3520] focus:outline-none"
              />
            </div>

            <select
              aria-label="Ordenar piezas"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-full border border-[#D4C4B0] bg-white px-3.5 py-2 text-xs font-semibold text-[#3E332B] focus:border-[#9E3520] focus:outline-none"
            >
              <option value="featured">Orden: Destacadas primero</option>
              <option value="recent">Orden: Más recientes</option>
              <option value="price_asc">Precio: Menor a mayor USDC</option>
              <option value="price_desc">Precio: Mayor a menor USDC</option>
            </select>
          </div>
        </div>

        {/* Barra de Filtros Dinámicos por Tipo de Artesanía */}
        <div
          role="group"
          aria-label="Filtrar exposición por tipo de artesanía"
          className="mt-5 flex flex-wrap gap-2 border-t border-[#EAE0D2] pt-4"
        >
          <button
            type="button"
            onClick={() => setSelectedSubcat("all")}
            className={`cursor-pointer rounded-full px-3.5 py-2 text-xs font-semibold transition ${
              selectedSubcat === "all"
                ? "bg-[#191411] text-[#FDF9F3] shadow-xs"
                : "border border-[#D8C8B4] bg-white text-[#4B3E35] hover:border-[#191411]"
            }`}
          >
            Todas ({pieces.length})
          </button>

          {realCount > 0 && (
            <button
              type="button"
              onClick={() => setSelectedSubcat("real_only")}
              className={`cursor-pointer rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                selectedSubcat === "real_only"
                  ? "bg-[#23533D] text-white shadow-xs"
                  : "border border-[#2B5B44]/35 bg-[#E9F2EC] text-[#1E4432] hover:border-[#23533D]"
              }`}
            >
              🎙️ Grabadas en vivo ({realCount})
            </button>
          )}

          {availableCategories.map((cat) => {
            const count = countsBySubcat.get(cat.id) || 0;
            const active = selectedSubcat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedSubcat(cat.id)}
                className={`cursor-pointer rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-[#9E3520] text-white shadow-xs"
                    : "border border-[#D8C8B4] bg-white text-[#4B3E35] hover:border-[#9E3520] hover:text-[#9E3520]"
                }`}
              >
                {cat.shortLabel}{" "}
                <span className="ml-0.5 opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grilla de Galería 3 Columnas */}
      {filteredPieces.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-[#DDD0BE] bg-[#FBF8F3] p-10 text-center">
          <p className="font-serif text-2xl font-semibold text-[#191411]">
            No encontramos piezas con ese filtro
          </p>
          <p className="mt-1 text-xs text-[#6B5B4E]">
            Probá limpiar la búsqueda o ver todas las categorías de la exposición.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSubcat("all");
              setQuery("");
            }}
            className="mt-4 cursor-pointer rounded-full bg-[#191411] px-5 py-2 text-xs font-semibold text-white"
          >
            Mostrar toda la exposición
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPieces.map((piece) => {
            const imgSrc = piece.photoFileName
              ? `/api/pieces/${piece.id}/media?kind=photo`
              : piece.photoFallbackSvg;
            const subcatId = detectPieceSubcategory(piece);
            const subcatLabel =
              PIECE_SUBCATEGORIES.find((c) => c.id === subcatId)?.shortLabel ||
              "Artesanía";
            const priceUsdc = piece.suggestedPriceUsdc || 18;
            const supportCount = piece.supports?.length || 0;
            const artisanPct = Math.round(piece.artisanBps / 100);
            const salaPct = Math.round(piece.salaBps / 100);

            return (
              <Link
                key={piece.id}
                href={`/p/${piece.id}`}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[#D8C8B4] bg-[#FBF8F3] shadow-[0_2px_12px_rgba(31,25,22,0.04)] transition duration-200 hover:-translate-y-1 hover:border-[#9E3520] hover:shadow-[0_12px_28px_rgba(31,25,22,0.09)]"
              >
                <div>
                  {/* Imagen 4:3 con insignias flotantes */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#221915]">
                    {imgSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imgSrc}
                        alt={piece.passport.craftMetadata.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center font-serif text-lg text-[#E6D7C5]">
                        {piece.passport.craftMetadata.title}
                      </div>
                    )}

                    <div className="absolute top-3 right-3 left-3 flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {!piece.isDemoSeed ? (
                          <span className="rounded-full bg-[#1E4D38]/95 px-2.5 py-1 text-[10px] font-semibold text-white shadow-xs backdrop-blur-sm">
                            🎙️ Voz Real
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#191411]/80 px-2.5 py-1 text-[10px] font-medium text-[#EFE6D8] backdrop-blur-sm">
                            Muestra Exposición
                          </span>
                        )}
                        {supportCount > 0 && (
                          <span className="rounded-full bg-[#9E3520]/95 px-2.5 py-1 text-[10px] font-semibold text-white shadow-xs backdrop-blur-sm">
                            ★ Destacada ({supportCount})
                          </span>
                        )}
                      </div>

                      <span className="shrink-0 rounded-full border border-white/25 bg-[#191411]/85 px-3 py-1 font-mono text-xs font-bold text-[#FDF9F3] backdrop-blur-sm">
                        {priceUsdc} USDC
                      </span>
                    </div>

                    <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between">
                      <span className="rounded-full bg-[#FDF9F3]/92 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#6E291A] shadow-xs">
                        {subcatLabel}
                      </span>
                      <span className="rounded-full bg-[#191411]/75 px-2 py-0.5 font-mono text-[10px] text-[#EDE3D4]">
                        {piece.id}
                      </span>
                    </div>
                  </div>

                  {/* Cuerpo editorial */}
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-semibold uppercase tracking-wider text-[#8C5B3E]">
                        {piece.passport.craftMetadata.localityOrRegion ||
                          "Salta, Argentina"}
                      </span>
                      {piece.passport.craftMetadata.artisanMentionedName && (
                        <span className="truncate font-medium text-[#23533D]">
                          {piece.passport.craftMetadata.artisanMentionedName}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 font-serif text-2xl font-bold leading-snug text-[#191411] transition group-hover:text-[#9E3520]">
                      {piece.passport.craftMetadata.title}
                    </h3>

                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#5C4D41] italic">
                      “{piece.passport.transcriptEs}”
                    </p>

                    {piece.passport.craftMetadata.materials.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {piece.passport.craftMetadata.materials
                          .slice(0, 3)
                          .map((mat, i) => (
                            <span
                              key={`${mat}-${i}`}
                              className="rounded-full border border-[#E5D9C8] bg-[#F4ECE0] px-2.5 py-0.5 text-[10px] font-medium text-[#4B3E35]"
                            >
                              {mat}
                            </span>
                          ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Pie con barra visual del reparto Soroban */}
                <div className="border-t border-[#EAE0D2] bg-[#F6EFE4]/70 px-5 py-3">
                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#E2D5C3]">
                    <div
                      style={{ width: `${artisanPct}%` }}
                      className="bg-[#2B6B4F]"
                    />
                    {salaPct > 0 && (
                      <div
                        style={{ width: `${salaPct}%` }}
                        className="bg-[#C87A3E]"
                      />
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#57493E]">
                      {salaPct > 0
                        ? `${artisanPct}% autora · ${salaPct}% sala`
                        : "100% directo al creador"}
                    </span>
                    <span className="font-semibold text-[#9E3520] group-hover:translate-x-0.5 transition">
                      Escuchar y comprar →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
