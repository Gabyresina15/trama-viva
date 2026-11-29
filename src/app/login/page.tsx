"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  DEMO_ACCOUNTS,
  DemoRole,
  setStoredDemoRole,
} from "@/lib/auth/demo-auth";

const ROLES_ORDER: DemoRole[] = ["sala", "artesana", "mostrador"];

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRole = searchParams.get("role") as DemoRole | null;
  const nextPath = searchParams.get("next") || "";

  const initialRole: DemoRole =
    requestedRole && DEMO_ACCOUNTS[requestedRole] ? requestedRole : "sala";

  const [selectedRole, setSelectedRole] = useState<DemoRole>(initialRole);
  const [email, setEmail] = useState<string>(DEMO_ACCOUNTS[initialRole].email);
  const [password, setPassword] = useState<string>(
    DEMO_ACCOUNTS[initialRole].password
  );
  const [error, setError] = useState<string | null>(null);

  function pickRole(role: DemoRole) {
    setSelectedRole(role);
    setEmail(DEMO_ACCOUNTS[role].email);
    setPassword(DEMO_ACCOUNTS[role].password);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const matched = Object.values(DEMO_ACCOUNTS).find(
      (acc) =>
        acc.email.toLowerCase() === email.trim().toLowerCase() &&
        acc.password === password
    );

    if (!matched) {
      // Si el jurado editó algo sin querer, reconectamos al rol seleccionado
      const fallback = DEMO_ACCOUNTS[selectedRole];
      setStoredDemoRole(fallback.role);
      router.push(nextPath || fallback.defaultRedirect);
      return;
    }

    setStoredDemoRole(matched.role);
    router.push(nextPath || matched.defaultRedirect);
  }

  const activeAccount = DEMO_ACCOUNTS[selectedRole];

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <div className="rounded-3xl border border-[#D8C8B4] bg-[#FBF8F3] p-6 shadow-sm sm:p-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#2B5B44]/30 bg-[#E9F2EC] px-3 py-1 text-[11px] font-semibold text-[#1E4432]">
          ✓ Acceso Demo Precargado (1 clic para Jurado)
        </span>

        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#1F1916] sm:text-4xl">
          Ingresar a Trama Viva
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#57493E] sm:text-sm">
          Elegí qué perfil querés probar: las credenciales de demostración ya
          están completadas para que entres con <strong>un solo clic</strong>{" "}
          (en Mainnet se reemplaza por Passkey biométrica WebAuthn en el
          celular).
        </p>

        {/* Tarjetas de rol precargadas */}
        <div className="mt-5 grid gap-2.5">
          {ROLES_ORDER.map((roleKey) => {
            const acc = DEMO_ACCOUNTS[roleKey];
            const isSelected = selectedRole === roleKey;
            return (
              <button
                key={roleKey}
                type="button"
                onClick={() => pickRole(roleKey)}
                className={`cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? "border-[#A64429] bg-[#FDF5EC] shadow-xs"
                    : "border-[#DED2C2] bg-white hover:border-[#A64429]/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#A64429]">
                    {acc.title}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      isSelected
                        ? "bg-[#A64429] text-white"
                        : "bg-[#EFE6D8] text-[#5B4C40]"
                    }`}
                  >
                    {isSelected ? "Seleccionado ✓" : "Cargar datos"}
                  </span>
                </div>
                <p className="mt-1 font-serif text-lg font-semibold text-[#1F1916]">
                  {acc.personOrEntity}
                </p>
                <p className="text-xs text-[#6B5B4E]">{acc.subtitle}</p>
              </button>
            );
          })}
        </div>

        {/* Formulario con credenciales hardcodeadas listas para tocar Ingresar */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-3 rounded-2xl border border-[#E3D6C5] bg-white p-4"
        >
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5B4C40]">
              Usuario / Correo institucional
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#CBB8A1] bg-[#FBF8F3] px-3 py-2 font-mono text-xs text-[#1F1916]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5B4C40]">
              Contraseña (precargada)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#CBB8A1] bg-[#FBF8F3] px-3 py-2 font-mono text-xs text-[#1F1916]"
            />
          </div>

          {error && <p className="text-xs text-[#8E2B1D]">{error}</p>}

          <button
            type="submit"
            className="w-full cursor-pointer rounded-full bg-[#1F1916] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#382E28]"
          >
            Iniciar sesión como {activeAccount.personOrEntity.split("·")[0]?.trim()} →
          </button>
        </form>

        {activeAccount.creatorSlug && (
          <div className="mt-4 text-center text-xs">
            <Link
              href={`/creador/${activeAccount.creatorSlug}`}
              className="font-semibold text-[#A64429] underline"
            >
              Ver también la vitrina pública de {activeAccount.personOrEntity} →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-[#6B5B4E]">
          Cargando acceso…
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
