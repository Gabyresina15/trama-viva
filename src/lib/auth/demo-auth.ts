export type DemoRole = "sala" | "artesana" | "mostrador";

export interface DemoAccount {
  role: DemoRole;
  title: string;
  personOrEntity: string;
  subtitle: string;
  email: string;
  password: string;
  defaultRedirect: string;
  creatorSlug?: string;
}

export const DEMO_ACCOUNTS: Record<DemoRole, DemoAccount> = {
  sala: {
    role: "sala",
    title: "Presidente / Dueño de Sala",
    personOrEntity: "Asociación Caykus · Sala 04",
    subtitle: "Mercado Artesanal de Salta · Panel de ventas, ranking y CRUD",
    email: "presidencia@caykus-salta.org.ar",
    password: "SalaCaykus2026!",
    defaultRedirect: "/sala",
  },
  artesana: {
    role: "artesana",
    title: "Artesano / Creador",
    personOrEntity: "Fabricio Lizárraga",
    subtitle: "Carnet Ley N° 7.237 #SAL-1042 · Retiros Soroban y vitrina propia",
    email: "fabricio.lizarraga@artesanos-salta.ar",
    password: "RobleYAcero2026!",
    defaultRedirect: "/artesana",
    creatorSlug: "fabricio-lizarraga",
  },
  mostrador: {
    role: "mostrador",
    title: "Vendedor de Mostrador",
    personOrEntity: "Puesto de Admisión · Sala Colectiva",
    subtitle: "Carga rápida de voz y etiquetas QR en menos de 45 segundos",
    email: "mostrador@caykus-salta.org.ar",
    password: "MostradorQR2026!",
    defaultRedirect: "/crear",
  },
};

export const DEMO_AUTH_STORAGE_KEY = "trama_viva_demo_role_v1";

export function getStoredDemoAccount(): DemoAccount | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEMO_AUTH_STORAGE_KEY) as DemoRole | null;
    if (raw && DEMO_ACCOUNTS[raw]) return DEMO_ACCOUNTS[raw];
    return null;
  } catch {
    return null;
  }
}

export function setStoredDemoRole(role: DemoRole | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!role) {
      window.localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
      fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    } else {
      window.localStorage.setItem(DEMO_AUTH_STORAGE_KEY, role);
      fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      }).catch(() => {});
    }
    window.dispatchEvent(new Event("trama-auth-change"));
  } catch {
    // ignore storage errors
  }
}
