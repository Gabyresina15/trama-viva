"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  DemoAccount,
  getStoredDemoAccount,
  setStoredDemoRole,
} from "@/lib/auth/demo-auth";

const NAV_LINKS = [
  { href: "/", label: "Exposición" },
  { href: "/sala", label: "Panel de Sala" },
  { href: "/artesana", label: "Cobros Artesano" },
  { href: "/etiquetas", label: "Etiquetas QR" },
  { href: "/validacion", label: "Validación" },
];

function HeaderAuthNavInner() {
  const pathname = usePathname();
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function sync() {
      setAccount(getStoredDemoAccount());
    }
    const id = window.setTimeout(sync, 0);
    window.addEventListener("trama-auth-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("trama-auth-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname?.startsWith(href) ?? false;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDD0BE] bg-[#FBF8F3]/95 shadow-[0_2px_16px_rgba(31,25,22,0.04)] backdrop-blur-md">
      {/* Guarda salteña superior */}
      <div className="salta-guarda-stripe h-1 w-full" aria-hidden="true" />

      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Marca editorial */}
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="group flex items-center gap-3"
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#8E2B1D] to-[#2A1B16] text-[#FDF9F3] shadow-xs transition group-hover:scale-105"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-5 w-5"
            >
              <path d="M12 3L20 12L12 21L4 12L12 3Z" />
              <path d="M12 7.5L16.5 12L12 16.5L7.5 12L12 7.5Z" />
            </svg>
          </span>
          <div className="leading-tight">
            <span className="block font-serif text-2xl font-bold tracking-tight text-[#191411]">
              Trama Viva
            </span>
            <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#8C5B3E]">
              Salta · Arte &amp; Soroban
            </span>
          </div>
        </Link>

        {/* Navegación central en escritorio */}
        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-1 rounded-full border border-[#E2D5C3] bg-[#F4ECE0]/80 p-1 lg:flex"
        >
          {NAV_LINKS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#191411] text-[#FDF9F3] shadow-xs"
                    : "text-[#57493E] hover:bg-white/70 hover:text-[#191411]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Acciones derechas */}
        <div className="hidden items-center gap-2.5 sm:flex">
          <Link
            href="/crear"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#9E3520] px-4 py-2 text-xs font-semibold text-[#FDF9F3] shadow-xs transition hover:bg-[#7F2817]"
          >
            <span>+ Grabar pieza</span>
          </Link>

          {account ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#2B5B44]/35 bg-[#E9F2EC] py-1 pr-1.5 pl-3 text-xs font-semibold text-[#1E4432]">
              <Link href="/login" className="max-w-[140px] truncate hover:underline">
                {account.personOrEntity.split("·")[0]?.trim()}
              </Link>
              <button
                type="button"
                onClick={() => setStoredDemoRole(null)}
                className="cursor-pointer rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5B4C40] transition hover:bg-[#FDF0ED] hover:text-[#8E2B1D]"
              >
                Salir
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center rounded-full border border-[#191411] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#191411] transition hover:bg-[#191411] hover:text-white"
            >
              Ingresar
            </Link>
          )}
        </div>

        {/* Botón menú móvil limpio */}
        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href="/crear"
            onClick={() => setMobileOpen(false)}
            className="rounded-full bg-[#9E3520] px-3 py-1.5 text-xs font-semibold text-white sm:hidden"
          >
            + Grabar
          </Link>
          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-label="Abrir menú de navegación"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#D8C8B4] bg-white text-[#191411]"
          >
            {mobileOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Gaveta móvil desplegable sin desbordes */}
      {mobileOpen && (
        <div className="border-t border-[#E5D9C8] bg-[#FBF8F3] px-4 pt-3 pb-5 lg:hidden">
          <div className="grid gap-1.5">
            {NAV_LINKS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    active
                      ? "bg-[#191411] text-white"
                      : "bg-white text-[#3E332B] border border-[#EAE0D2]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="text-xs opacity-60">→</span>
                </Link>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5D9C8] pt-3">
            {account ? (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-semibold text-[#1E4432]"
                >
                  ✓ {account.personOrEntity}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setStoredDemoRole(null);
                    setMobileOpen(false);
                  }}
                  className="rounded-full border border-[#C94A38]/40 bg-white px-3 py-1 text-xs font-semibold text-[#8E2B1D]"
                >
                  Cerrar sesión
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full rounded-xl bg-[#191411] py-2.5 text-center text-xs font-semibold text-white"
              >
                Ingresar (Perfiles Demo a 1 clic) →
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function HeaderAuthNav() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-40 border-b border-[#DDD0BE] bg-[#FBF8F3]/95 backdrop-blur-md">
          <div className="salta-guarda-stripe h-1 w-full" aria-hidden="true" />
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <span className="font-serif text-2xl font-bold tracking-tight text-[#191411]">
              Trama Viva
            </span>
          </div>
        </header>
      }
    >
      <HeaderAuthNavInner />
    </Suspense>
  );
}
