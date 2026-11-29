"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  DemoAccount,
  getStoredDemoAccount,
  setStoredDemoRole,
} from "@/lib/auth/demo-auth";

export function HeaderAuthNav() {
  const [account, setAccount] = useState<DemoAccount | null>(null);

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

  return (
    <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium sm:gap-2.5 sm:text-sm">
      <Link
        href="/validacion"
        className="px-1.5 py-1.5 text-[#6B5B4E] underline-offset-4 transition hover:text-[#A64429] hover:underline"
      >
        Validación
      </Link>
      <Link
        href="/sala"
        className="rounded-full border border-[#D4C4B0] bg-[#FBF8F3] px-3 py-1.5 text-[#4B3E35] transition hover:border-[#A64429] hover:text-[#A64429]"
      >
        Panel Sala
      </Link>
      <Link
        href="/artesana"
        className="rounded-full border border-[#D4C4B0] px-3 py-1.5 text-[#4B3E35] transition hover:border-[#A64429] hover:text-[#A64429]"
      >
        Mis cobros
      </Link>
      <Link
        href="/crear"
        className="rounded-full bg-[#A64429] px-3.5 py-1.5 text-[#FDF9F3] shadow-sm transition hover:bg-[#8C361E]"
      >
        + Grabar
      </Link>

      {account ? (
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#2B5B44]/35 bg-[#E9F2EC] px-2.5 py-1 text-[11px] font-semibold text-[#1E4432]">
          <Link href="/login" className="hover:underline">
            👤 {account.personOrEntity.split("·")[0]?.trim()}
          </Link>
          <button
            type="button"
            onClick={() => setStoredDemoRole(null)}
            title="Cambiar cuenta o salir"
            className="cursor-pointer rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] text-[#5B4C40] hover:text-[#8E2B1D]"
          >
            Salir
          </button>
        </div>
      ) : (
        <Link
          href="/login"
          className="rounded-full border border-[#1F1916] bg-[#1F1916] px-3 py-1.5 text-xs font-semibold text-[#FDF9F3] transition hover:bg-[#382E28]"
        >
          Ingresar
        </Link>
      )}
    </nav>
  );
}
