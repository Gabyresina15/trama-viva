export interface StoredPasskeyInfo {
  credentialId: string;
  label: string;
  createdAt: string;
}

const PASSKEY_STORAGE_KEY = "trama_viva_passkey_v1";

export function getStoredPasskey(): StoredPasskeyInfo | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PASSKEY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredPasskeyInfo) : null;
  } catch {
    return null;
  }
}

export function isWebAuthnAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    Boolean(navigator.credentials?.create)
  );
}

function toBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(padded);
  const arr = new ArrayBuffer(bin.length);
  const out = new Uint8Array(arr);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Crea una Passkey biométrica real en el dispositivo (WebAuthn secp256r1 / P-256,
 * el mismo algoritmo nativo soportado por Soroban Smart Wallets en Stellar Protocol 21+).
 */
export async function registerDevicePasskey(
  artisanDisplayName: string
): Promise<StoredPasskeyInfo> {
  if (!isWebAuthnAvailable()) {
    throw new Error("Este navegador no soporta Passkeys biométricas WebAuthn.");
  }

  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  const userId = new Uint8Array(16);
  crypto.getRandomValues(userId);

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: "Trama Viva · Smart Wallet Salta",
        id: window.location.hostname,
      },
      user: {
        id: userId,
        name: artisanDisplayName.toLowerCase().replace(/\s+/g, "."),
        displayName: artisanDisplayName,
      },
      // ES256 (-7) = secp256r1 (nativo en Soroban Protocol 21+), RS256 (-257) fallback
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        userVerification: "preferred",
        residentKey: "preferred",
      },
      timeout: 45000,
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("No se completó el registro biométrico.");
  }

  const info: StoredPasskeyInfo = {
    credentialId: toBase64Url(credential.rawId),
    label: artisanDisplayName,
    createdAt: new Date().toISOString(),
  };

  window.localStorage.setItem(PASSKEY_STORAGE_KEY, JSON.stringify(info));
  return info;
}

/**
 * Solicita firma biométrica real (huella / rostro / PIN) contra la Passkey registrada
 * antes de autorizar un retiro no-custodial.
 */
export async function verifyDevicePasskey(
  credentialIdBase64Url: string
): Promise<boolean> {
  if (!isWebAuthnAvailable()) return false;
  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId: window.location.hostname,
      allowCredentials: [
        {
          type: "public-key",
          id: fromBase64Url(credentialIdBase64Url),
        },
      ],
      userVerification: "preferred",
      timeout: 45000,
    },
  });

  return Boolean(assertion);
}
