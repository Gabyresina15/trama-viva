import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import {
  CraftCategory,
  PieceMetadataPatch,
  PieceRecord,
  PieceSubcategory,
  SupportReceiptRecord,
  serializeCanonicalPackage,
  sha256Hex,
} from "@/lib/types/trama";

const DEFAULT_SALA =
  process.env.SALA_PUBLIC_KEY ||
  "GDOCBPHEP3JWETL5DUDNHECK4LUAJDMQFH2B7APBET3CAKSWXM3CTVP6";
const DEFAULT_ARTESANA =
  process.env.ARTESANA_PUBLIC_KEY ||
  "GASRK6WN7ZNDXMUYPWGBL4NHMDVWZRNTPTQ75XFK37B3FH6SVNMVAHMY";
const DEFAULT_CONTRACT_ID =
  process.env.NEXT_PUBLIC_TRAMA_VIVA_CONTRACT_ID?.trim() ||
  "CDK6FDRZK5TQ544VDDXFPWXC3OEPXI2RQFA2MMASYIDVFKHG3YLSYIDR";

function isVercelBlobEnabled(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
      process.env.BLOB_STORE_ID?.trim()
  );
}

async function readPrivateBlobBuffer(
  pathname: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  try {
    const res = await get(pathname, { access: "private", useCache: false });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    const arr = await new Response(res.stream).arrayBuffer();
    return {
      buffer: Buffer.from(arr),
      contentType: res.blob.contentType || "application/octet-stream",
    };
  } catch {
    return null;
  }
}

let resolvedBaseDir: string | null = null;

async function getStorageRoot(): Promise<string> {
  if (resolvedBaseDir) return resolvedBaseDir;

  const localDir = path.join(process.cwd(), ".data");
  try {
    await fs.mkdir(path.join(localDir, "pieces"), { recursive: true });
    await fs.mkdir(path.join(localDir, "receipts"), { recursive: true });
    resolvedBaseDir = localDir;
    return localDir;
  } catch {
    const tmpDir = path.join(os.tmpdir(), "trama-viva-data");
    await fs.mkdir(path.join(tmpDir, "pieces"), { recursive: true });
    await fs.mkdir(path.join(tmpDir, "receipts"), { recursive: true });
    resolvedBaseDir = tmpDir;
    return tmpDir;
  }
}

/**
 * Genera un archivo WAV sintético cálido (acorde acústico suave de 3 segundos)
 * para las piezas semilla de demostración, garantizando que el reproductor
 * y el cálculo SHA-256 real funcionen en cualquier navegador desde el minuto cero.
 */
export function generateSeedDemoWavBuffer(seedFreq = 293.66): Buffer {
  const sampleRate = 16000;
  const durationSeconds = 3;
  const numSamples = sampleRate * durationSeconds;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.min(1, t * 4) * Math.exp(-t * 0.85);
    const fundamental = Math.sin(2 * Math.PI * seedFreq * t);
    const fifth = 0.45 * Math.sin(2 * Math.PI * (seedFreq * 1.5) * t);
    const octave = 0.25 * Math.sin(2 * Math.PI * (seedFreq * 2) * t);
    const sample = Math.max(
      -1,
      Math.min(1, envelope * 0.45 * (fundamental + fifth + octave))
    );
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }

  return buffer;
}

function buildCraftArtworkSvg(params: {
  subcat: PieceSubcategory;
  title: string;
  locality: string;
  bgStart: string;
  bgEnd: string;
}): string {
  const motifs: Record<PieceSubcategory, string> = {
    ponchos: `
      <rect x="230" y="95" width="340" height="350" rx="14" fill="#7A1C18" stroke="#E8D8C8" stroke-opacity="0.35" stroke-width="2"/>
      <rect x="252" y="95" width="22" height="350" fill="#161210"/>
      <rect x="526" y="95" width="22" height="350" fill="#161210"/>
      <polygon points="400,130 432,195 400,260 368,195" fill="#161210" stroke="#D9C3A9" stroke-width="2"/>
      <line x1="400" y1="95" x2="400" y2="215" stroke="#F5EBE0" stroke-width="4"/>
      <g stroke="#D9C3A9" stroke-opacity="0.55" stroke-width="2">
        <line x1="245" y1="445" x2="245" y2="472"/><line x1="280" y1="445" x2="280" y2="472"/>
        <line x1="315" y1="445" x2="315" y2="472"/><line x1="350" y1="445" x2="350" y2="472"/>
        <line x1="385" y1="445" x2="385" y2="472"/><line x1="420" y1="445" x2="420" y2="472"/>
        <line x1="455" y1="445" x2="455" y2="472"/><line x1="490" y1="445" x2="490" y2="472"/>
        <line x1="525" y1="445" x2="525" y2="472"/><line x1="555" y1="445" x2="555" y2="472"/>
      </g>`,
    cuchillos: `
      <g transform="rotate(-18 400 265)">
        <path d="M165 265 L455 245 L495 265 L455 282 L165 275 Z" fill="#D9DEE2" stroke="#F8FAFC" stroke-width="2"/>
        <line x1="195" y1="264" x2="445" y2="255" stroke="#94A3B8" stroke-width="2"/>
        <rect x="452" y="236" width="22" height="56" rx="5" fill="#C8B28A" stroke="#F5EBE0" stroke-width="2"/>
        <path d="M474 244 C540 242, 595 248, 625 264 C595 282, 540 286, 474 284 Z" fill="#5A3824" stroke="#D6B996" stroke-width="2.5"/>
        <circle cx="515" cy="264" r="5" fill="#E2CFA9"/><circle cx="555" cy="264" r="5" fill="#E2CFA9"/><circle cx="592" cy="264" r="5" fill="#E2CFA9"/>
      </g>`,
    materas: `
      <path d="M310 155 C310 105, 490 105, 490 155" fill="none" stroke="#C89B6E" stroke-width="10" stroke-linecap="round"/>
      <rect x="275" y="155" width="250" height="285" rx="34" fill="#6E3F24" stroke="#E5C9A8" stroke-width="2.5"/>
      <rect x="302" y="210" width="196" height="115" rx="14" fill="#8C5332" stroke="#E5C9A8" stroke-dasharray="6 5" stroke-width="2"/>
      <polygon points="400,235 435,268 400,301 365,268" fill="none" stroke="#F5EBE0" stroke-width="2.2"/>
      <line x1="400" y1="155" x2="400" y2="215" stroke="#E5C9A8" stroke-width="6"/>`,
    mantas: `
      <rect x="190" y="130" width="420" height="280" rx="10" fill="#6B3A26" stroke="#E8D8C8" stroke-opacity="0.4" stroke-width="2"/>
      <rect x="190" y="175" width="420" height="32" fill="#A65A38" fill-opacity="0.75"/>
      <rect x="190" y="330" width="420" height="32" fill="#A65A38" fill-opacity="0.75"/>
      <g stroke="#F5EBE0" stroke-opacity="0.7" stroke-width="2.2" fill="none">
        <polygon points="400,215 450,270 400,325 350,270"/>
        <polygon points="290,225 330,270 290,315 250,270"/>
        <polygon points="510,225 550,270 510,315 470,270"/>
      </g>`,
    chalecos: `
      <path d="M295 115 L355 115 L400 185 L445 115 L505 115 L535 205 L515 430 L285 430 L265 205 Z" fill="#856A54" stroke="#F5EBE0" stroke-width="2.5"/>
      <line x1="400" y1="185" x2="400" y2="430" stroke="#3B2D23" stroke-width="4"/>
      <circle cx="400" cy="235" r="5" fill="#F5EBE0"/><circle cx="400" cy="285" r="5" fill="#F5EBE0"/><circle cx="400" cy="335" r="5" fill="#F5EBE0"/><circle cx="400" cy="385" r="5" fill="#F5EBE0"/>
      <g stroke="#E8D8C8" stroke-opacity="0.45" stroke-width="2" fill="none">
        <path d="M325 160 L340 180 L325 200 L340 220 L325 240 L340 260 L325 280 L340 300 L325 320"/>
        <path d="M475 160 L460 180 L475 200 L460 220 L475 240 L460 260 L475 280 L460 300 L475 320"/>
      </g>`,
    gorros: `
      <circle cx="400" cy="108" r="18" fill="#E8D8C8"/>
      <path d="M265 320 C265 170, 335 120, 400 120 C465 120, 535 170, 535 320 L555 415 L495 365 L305 365 L245 415 Z" fill="#7C4D36" stroke="#F5EBE0" stroke-width="2.5"/>
      <path d="M273 265 L527 265 M268 308 L532 308" stroke="#F5EBE0" stroke-width="3"/>
      <g stroke="#F5EBE0" stroke-width="2" fill="none">
        <polyline points="285,286 310,270 335,302 360,270 385,302 410,270 435,302 460,270 485,302 515,274"/>
      </g>`,
    mates: `
      <line x1="445" y1="105" x2="405" y2="235" stroke="#CBD5E1" stroke-width="9" stroke-linecap="round"/>
      <ellipse cx="400" cy="235" rx="75" ry="18" fill="#94A3B8" stroke="#F8FAFC" stroke-width="2"/>
      <path d="M325 235 C305 325, 335 420, 400 420 C465 420, 495 325, 475 235 Z" fill="#6E3B23" stroke="#E8D8C8" stroke-width="2.5"/>`,
    ceramica_otros: `
      <ellipse cx="400" cy="145" rx="58" ry="16" fill="#5A2D1E" stroke="#E8D8C8" stroke-width="2.5"/>
      <path d="M342 145 C355 190, 275 235, 285 335 C292 405, 345 435, 400 435 C455 435, 508 405, 515 335 C525 235, 445 190, 458 145 Z" fill="#8E422A" stroke="#F5EBE0" stroke-width="2.5"/>
      <path d="M288 305 L512 305 M292 348 L508 348" stroke="#F5EBE0" stroke-opacity="0.65" stroke-width="2.5"/>`,
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${params.bgStart}"/>
        <stop offset="100%" stop-color="${params.bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="600" fill="url(#bg)"/>
    <circle cx="400" cy="275" r="210" fill="#ffffff" fill-opacity="0.04"/>
    ${motifs[params.subcat]}
    <text x="48" y="64" fill="#E6D5C3" fill-opacity="0.8" font-family="sans-serif" font-size="16" letter-spacing="3.5">EXPOSICIÓN DEMO · SALTA TESTNET</text>
    <text x="48" y="532" fill="#FDF9F3" font-family="Georgia, serif" font-size="28" font-weight="bold">${params.title}</text>
    <text x="48" y="565" fill="#D8C4B0" font-family="sans-serif" font-size="17">${params.locality}</text>
  </svg>`;
}

function buildSeedRecord(params: {
  id: string;
  sorobanSymbol: string;
  subcat: PieceSubcategory;
  suggestedPriceUsdc: number;
  title: string;
  artisanName: string;
  locality: string;
  category: CraftCategory;
  technique: string;
  materials: string[];
  makingTime: string;
  transcriptEs: string;
  en: string;
  pt: string;
  artisanBps: number;
  freq: number;
  bgStart: string;
  bgEnd: string;
}): PieceRecord {
  const wav = generateSeedDemoWavBuffer(params.freq);
  const audioSha256 = sha256Hex(wav);
  const canonicalPackageJson = serializeCanonicalPackage({
    v: 1,
    pieceId: params.id,
    audioSha256,
    salaAddress: DEFAULT_SALA,
    artisanAddress: DEFAULT_ARTESANA,
    artisanBps: params.artisanBps,
  });
  const passportHashHex = sha256Hex(canonicalPackageJson);
  const contractId = DEFAULT_CONTRACT_ID;
  const explorerBase =
    process.env.NEXT_PUBLIC_EXPLORER_BASE ||
    "https://stellar.expert/explorer/testnet";

  const svg = buildCraftArtworkSvg({
    subcat: params.subcat,
    title: params.title,
    locality: params.locality,
    bgStart: params.bgStart,
    bgEnd: params.bgEnd,
  });

  return {
    id: params.id,
    sorobanSymbol: params.sorobanSymbol,
    createdAt: "2026-11-26T16:00:00.000Z",
    isDemoSeed: true,
    productSubcategory: params.subcat,
    suggestedPriceUsdc: params.suggestedPriceUsdc,
    splitPresetId: params.artisanBps === 10000 ? "directo_100" : "sala_colectiva",
    artisanBps: params.artisanBps,
    salaBps: 10000 - params.artisanBps,
    salaAddress: DEFAULT_SALA,
    artisanAddress: DEFAULT_ARTESANA,
    audioMimeType: "audio/wav",
    photoFallbackSvg: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
    audioSha256,
    canonicalPackageJson,
    passportHashHex,
    aiSource: "manual_fallback",
    passport: {
      transcriptEs: params.transcriptEs,
      translations: {
        en: params.en,
        pt: params.pt,
      },
      craftMetadata: {
        title: params.title,
        artisanMentionedName: params.artisanName,
        localityOrRegion: params.locality,
        category: params.category,
        technique: params.technique,
        materials: params.materials,
        estimatedMakingTime: params.makingTime,
      },
      qualityCheck: {
        isRelevantAudio: true,
        audioClarity: "high",
        missingCriticalInfo: [],
      },
    },
    registrationTxHash:
      "6326bc0a7d83f5e3ea51446d85c5adca46be5c578fa02eda24f161f179e9d865",
    contractId,
    explorerTxUrl: `${explorerBase}/tx/6326bc0a7d83f5e3ea51446d85c5adca46be5c578fa02eda24f161f179e9d865`,
    explorerContractUrl: `${explorerBase}/contract/${contractId}`,
    chainMode: "soroban_testnet",
    supports: [],
  };
}

const DEMO_SEEDS: Record<string, () => { record: PieceRecord; audio: Buffer }> = {
  "pieza-demo-poncho": () => ({
    record: buildSeedRecord({
      id: "pieza-demo-poncho",
      sorobanSymbol: "pieza_demo_poncho",
      subcat: "ponchos",
      suggestedPriceUsdc: 95,
      title: "Poncho salteño tradicional de guarda y flecos",
      artisanName: "Taller Tejedoras de Seclantás (Demo)",
      locality: "Seclantás · Valles Calchaquíes",
      category: "textil",
      technique: "Urdido y tejido en telar criollo con costura de paños y flecos a mano",
      materials: ["Lana merino hilada", "Tinte carmesí y luto", "Hilo torcido"],
      makingTime: "22 días de telar y terminación",
      transcriptEs:
        "Muestra de exposición: poncho tradicional tejido paño por paño en telar criollo en Seclantás, respetando las franjas negras de guarda y el fleco anudado a mano.",
      en: "Exhibition showcase: traditional Salta poncho woven panel by panel on a creole loom in Seclantás, featuring classic black mourning stripes and hand-knotted fringes.",
      pt: "Amostra de exposição: poncho tradicional saltenho tecido em tear crioulo em Seclantás, respeitando as faixas pretas e franjas feitas à mão.",
      artisanBps: 8500,
      freq: 261.63,
      bgStart: "#1F1412",
      bgEnd: "#5E1914",
    }),
    audio: generateSeedDemoWavBuffer(261.63),
  }),
  "pieza-demo-cuchillo": () => ({
    record: buildSeedRecord({
      id: "pieza-demo-cuchillo",
      sorobanSymbol: "pieza_demo_cuchillo",
      subcat: "cuchillos",
      suggestedPriceUsdc: 48,
      title: "Cuchillo criollo encabado en guayacán y alpaca",
      artisanName: "Taller Platería y Forja Salteña (Demo)",
      locality: "Cerrillos · Valle de Lerma",
      category: "plateria",
      technique: "Forjado artesanal de hoja al carbono, virola cincelada en alpaca y vaina cosida a lezna",
      materials: ["Acero al carbono", "Madera de guayacán", "Alpaca cincelada"],
      makingTime: "5 días de forja y cincelado",
      transcriptEs:
        "Muestra de exposición: cuchillo regional forjado y templado en taller familiar, encabado en madera dura de guayacán estacionado con botón y virola cincelados en alpaca.",
      en: "Exhibition showcase: regional gaucho knife forged and tempered in a family workshop, fitted with seasoned guayacán hardwood and hand-chiseled nickel silver.",
      pt: "Amostra de exposição: faca regional forjada artesanalmente com cabo de madeira guayacán e detalhes cinzelados em alpaca.",
      artisanBps: 8500,
      freq: 329.63,
      bgStart: "#181C20",
      bgEnd: "#3E3127",
    }),
    audio: generateSeedDemoWavBuffer(329.63),
  }),
  "pieza-demo-matera": () => ({
    record: buildSeedRecord({
      id: "pieza-demo-matera",
      sorobanSymbol: "pieza_demo_matera",
      subcat: "materas",
      suggestedPriceUsdc: 34,
      title: "Matera rígida en cuero de suela y frente de chaguar",
      artisanName: "Taller Talabartería y Fibra (Demo)",
      locality: "Chicoana · Salta",
      category: "cesteria",
      technique: "Costura de talabartería con tiento crudo y aplique tejido en fibra vegetal de chaguar",
      materials: ["Cuero de suela curtido vegetal", "Fibra de chaguar", "Tiento de potro"],
      makingTime: "4 días de corte, tejido y costura",
      transcriptEs:
        "Muestra de exposición: matera salteña cosida a mano con cuero curtido al quebracho e inserto frontal de fibra de chaguar teñida con resinas del monte.",
      en: "Exhibition showcase: hand-stitched Salta mate bag crafted from vegetable-tanned saddle leather with a natural chaguar plant-fiber woven front.",
      pt: "Amostra de exposição: bolsa mateira costurada à mão em couro curtido vegetal com detalhe frontal tecido em fibra de chaguar.",
      artisanBps: 8500,
      freq: 311.13,
      bgStart: "#211711",
      bgEnd: "#5C3822",
    }),
    audio: generateSeedDemoWavBuffer(311.13),
  }),
  "pieza-demo-telar": () => ({
    record: buildSeedRecord({
      id: "pieza-demo-telar",
      sorobanSymbol: "pieza_demo_telar",
      subcat: "mantas",
      suggestedPriceUsdc: 65,
      title: "Manta y camino en telar criollo teñido con nogal",
      artisanName: "Muestra de Taller Calchaquí (Demo)",
      locality: "Cachi · Valles Calchaquíes",
      category: "textil",
      technique: "Telar criollo de pedales y teñido en olla con cáscara de nogal",
      materials: ["Fibra de llama y oveja", "Tinte natural de nogal"],
      makingTime: "9 días de urdido y tejido",
      transcriptEs:
        "Muestra de exposición: manta tejida a pala y telar en los Valles Calchaquíes con lanas naturales teñidas con cáscara de nuez.",
      en: "Exhibition showcase: handwoven blanket from the Calchaquí Valleys crafted on a creole loom using natural walnut-dyed wool.",
      pt: "Amostra de exposição: manta tecida em tear crioulo nos Vales Calchaquíes com lã natural tingida com casca de nogueira.",
      artisanBps: 8500,
      freq: 293.66,
      bgStart: "#231915",
      bgEnd: "#5C2C1D",
    }),
    audio: generateSeedDemoWavBuffer(293.66),
  }),
  "pieza-demo-chaleco": () => ({
    record: buildSeedRecord({
      id: "pieza-demo-chaleco",
      sorobanSymbol: "pieza_demo_chaleco",
      subcat: "chalecos",
      suggestedPriceUsdc: 42,
      title: "Chaleco tejido a mano en lana cruda y botones de madera",
      artisanName: "Cooperativa Hilanderas de Molinos (Demo)",
      locality: "Molinos · Valles Calchaquíes",
      category: "textil",
      technique: "Hilado a huso (pushka) y tejido a dos agujas con punto trenzado",
      materials: ["Lana cruda de oveja", "Botones de algarrobo"],
      makingTime: "7 días de hilado y tejido",
      transcriptEs:
        "Muestra de exposición: chaleco abrigado tejido con lana pura sin teñir, respetando el color crudo natural del vellón y botones tallados en algarrobo.",
      en: "Exhibition showcase: warm hand-knit vest made with undyed hand-spun sheep wool and carved carob wood buttons.",
      pt: "Amostra de exposição: colete tecido à mão em lã pura crua fiada em fuso com botões de madeira de alfarrobeira.",
      artisanBps: 8500,
      freq: 369.99,
      bgStart: "#241E1A",
      bgEnd: "#5A4738",
    }),
    audio: generateSeedDemoWavBuffer(369.99),
  }),
  "pieza-demo-gorro": () => ({
    record: buildSeedRecord({
      id: "pieza-demo-gorro",
      sorobanSymbol: "pieza_demo_gorro",
      subcat: "gorros",
      suggestedPriceUsdc: 22,
      title: "Gorro andino tejido en fibra de alpaca y lana",
      artisanName: "Comunidad Tejedoras de la Puna (Demo)",
      locality: "San Antonio de los Cobres · Puna Salteña",
      category: "textil",
      technique: "Tejido circular a cinco agujas con guarda geométrica puneña",
      materials: ["Fibra suave de alpaca", "Lana de oveja de altura"],
      makingTime: "3 días de labor",
      transcriptEs:
        "Muestra de exposición: gorro de abrigo con orejeras tejido en San Antonio de los Cobres mezclando suavidad de alpaca y lana de oveja en tonos naturales de la Puna.",
      en: "Exhibition showcase: high-altitude Andean winter hat hand-knit in San Antonio de los Cobres blending soft alpaca fiber and sheep wool.",
      pt: "Amostra de exposição: gorro andino tecido à mão em San Antonio de los Cobres com fibra macia de alpaca e lã natural da Puna.",
      artisanBps: 10000,
      freq: 392.0,
      bgStart: "#1F1916",
      bgEnd: "#4E3529",
    }),
    audio: generateSeedDemoWavBuffer(392.0),
  }),
  "pieza-demo-ceramica": () => ({
    record: buildSeedRecord({
      id: "pieza-demo-ceramica",
      sorobanSymbol: "pieza_demo_ceramica",
      subcat: "ceramica_otros",
      suggestedPriceUsdc: 28,
      title: "Vasija bruñida a piedra con engobe mineral",
      artisanName: "Muestra de Alfarería (Demo)",
      locality: "Animaná · Valles Calchaquíes",
      category: "ceramica",
      technique: "Modelado a rollo, engobe de arcillas locales y bruñido con canto rodado",
      materials: ["Arcilla roja recolectada", "Pigmentos minerales"],
      makingTime: "6 días entre modelado y horneado a leña",
      transcriptEs:
        "Muestra de exposición: alfarería modelada a mano sin torno, bruñida con piedra de río y horneada a leña.",
      en: "Exhibition showcase: hand-coiled pottery shaped without a wheel, river-stone burnished and wood-fired.",
      pt: "Amostra de exposição: cerâmica modelada à mão sem torno, polida com pedra de rio e queimada a lenha.",
      artisanBps: 8500,
      freq: 349.23,
      bgStart: "#211814",
      bgEnd: "#523222",
    }),
    audio: generateSeedDemoWavBuffer(349.23),
  }),
};

export async function savePieceWithMedia(params: {
  record: PieceRecord;
  audioBuffer: Buffer;
  audioExt: string;
  photoBuffer?: Buffer;
  photoExt?: string;
}): Promise<PieceRecord> {
  const audioFileName = `audio.${params.audioExt}`;
  let photoFileName: string | undefined;
  if (params.photoBuffer && params.photoExt) {
    photoFileName = `photo.${params.photoExt}`;
  }

  const finalRecord: PieceRecord = {
    ...params.record,
    audioFileName,
    photoFileName,
  };

  if (isVercelBlobEnabled()) {
    const id = params.record.id;
    await put(`pieces/${id}/${audioFileName}`, params.audioBuffer, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: params.record.audioMimeType || "audio/webm",
    });

    if (params.photoBuffer && photoFileName) {
      await put(`pieces/${id}/${photoFileName}`, params.photoBuffer, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: params.record.photoMimeType || "image/jpeg",
      });
    }

    await put(
      `pieces/${id}/piece.json`,
      JSON.stringify(finalRecord, null, 2),
      {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      }
    );

    return finalRecord;
  }

  const root = await getStorageRoot();
  const pieceDir = path.join(root, "pieces", params.record.id);
  await fs.mkdir(pieceDir, { recursive: true });
  await fs.writeFile(path.join(pieceDir, audioFileName), params.audioBuffer);

  if (params.photoBuffer && photoFileName) {
    await fs.writeFile(path.join(pieceDir, photoFileName), params.photoBuffer);
  }

  await fs.writeFile(
    path.join(pieceDir, "piece.json"),
    JSON.stringify(finalRecord, null, 2),
    "utf-8"
  );

  return finalRecord;
}

export async function getPieceById(id: string): Promise<PieceRecord | null> {
  const normalized = id.trim().toLowerCase();

  if (isVercelBlobEnabled()) {
    const blobData = await readPrivateBlobBuffer(
      `pieces/${normalized}/piece.json`
    );
    if (blobData) {
      try {
        return JSON.parse(blobData.buffer.toString("utf-8")) as PieceRecord;
      } catch {
        // continúa al fallback
      }
    }
    if (DEMO_SEEDS[normalized]) {
      return DEMO_SEEDS[normalized]().record;
    }
    return null;
  }

  const root = await getStorageRoot();
  const jsonPath = path.join(root, "pieces", normalized, "piece.json");

  try {
    const raw = await fs.readFile(jsonPath, "utf-8");
    return JSON.parse(raw) as PieceRecord;
  } catch {
    if (DEMO_SEEDS[normalized]) {
      return DEMO_SEEDS[normalized]().record;
    }
    return null;
  }
}

export async function getPieceMediaBuffer(
  id: string,
  kind: "audio" | "photo"
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const normalized = id.trim().toLowerCase();
  const piece = await getPieceById(normalized);
  if (!piece) return null;

  if (isVercelBlobEnabled()) {
    if (kind === "audio") {
      if (piece.audioFileName) {
        const media = await readPrivateBlobBuffer(
          `pieces/${normalized}/${piece.audioFileName}`
        );
        if (media) {
          return {
            buffer: media.buffer,
            mimeType: piece.audioMimeType || media.contentType || "audio/webm",
          };
        }
      }
      if (DEMO_SEEDS[normalized]) {
        return {
          buffer: DEMO_SEEDS[normalized]().audio,
          mimeType: "audio/wav",
        };
      }
      return null;
    }

    if (piece.photoFileName) {
      const media = await readPrivateBlobBuffer(
        `pieces/${normalized}/${piece.photoFileName}`
      );
      if (media) {
        return {
          buffer: media.buffer,
          mimeType: piece.photoMimeType || media.contentType || "image/jpeg",
        };
      }
    }
    return null;
  }

  const root = await getStorageRoot();

  if (kind === "audio") {
    if (piece.audioFileName) {
      try {
        const buf = await fs.readFile(
          path.join(root, "pieces", normalized, piece.audioFileName)
        );
        return { buffer: buf, mimeType: piece.audioMimeType || "audio/webm" };
      } catch {
        // Fallback a seed si corresponde
      }
    }
    if (DEMO_SEEDS[normalized]) {
      return {
        buffer: DEMO_SEEDS[normalized]().audio,
        mimeType: "audio/wav",
      };
    }
    return null;
  }

  if (piece.photoFileName) {
    try {
      const buf = await fs.readFile(
        path.join(root, "pieces", normalized, piece.photoFileName)
      );
      return { buffer: buf, mimeType: piece.photoMimeType || "image/jpeg" };
    } catch {
      return null;
    }
  }

  return null;
}

export async function listPieces(): Promise<PieceRecord[]> {
  const records: PieceRecord[] = [];

  if (isVercelBlobEnabled()) {
    try {
      const { blobs } = await list({ prefix: "pieces/" });
      const jsonBlobs = blobs.filter((b) => b.pathname.endsWith("/piece.json"));
      const loaded = await Promise.all(
        jsonBlobs.map(async (b) => {
          const res = await readPrivateBlobBuffer(b.pathname);
          if (!res) return null;
          try {
            return JSON.parse(res.buffer.toString("utf-8")) as PieceRecord;
          } catch {
            return null;
          }
        })
      );
      for (const item of loaded) {
        if (item) records.push(item);
      }
    } catch {
      // Fallback a seeds si el blob está vacío o inicializando
    }
  } else {
    const root = await getStorageRoot();
    const piecesDir = path.join(root, "pieces");
    try {
      const entries = await fs.readdir(piecesDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        try {
          const raw = await fs.readFile(
            path.join(piecesDir, entry.name, "piece.json"),
            "utf-8"
          );
          records.push(JSON.parse(raw) as PieceRecord);
        } catch {
          // Ignora carpetas incompletas
        }
      }
    } catch {
      // Sin piezas creadas aún
    }
  }

  const existingIds = new Set(records.map((r) => r.id));
  for (const [seedId, build] of Object.entries(DEMO_SEEDS)) {
    if (!existingIds.has(seedId)) {
      records.push(build().record);
    }
  }

  for (const item of records) {
    if (DEMO_SEEDS[item.id]) {
      const freshSeed = DEMO_SEEDS[item.id]().record;
      item.isDemoSeed = true;
      item.photoFallbackSvg = freshSeed.photoFallbackSvg;
      item.productSubcategory = item.productSubcategory || freshSeed.productSubcategory;
      item.suggestedPriceUsdc = item.suggestedPriceUsdc || freshSeed.suggestedPriceUsdc;
    }
  }

  return records.sort((a, b) => {
    const aSeed = Boolean(a.isDemoSeed);
    const bSeed = Boolean(b.isDemoSeed);
    if (aSeed !== bSeed) return aSeed ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}

export async function updatePieceMetadata(
  id: string,
  patch: PieceMetadataPatch
): Promise<PieceRecord | null> {
  const normalized = id.trim().toLowerCase();
  const existing = await getPieceById(normalized);
  if (!existing) return null;

  const updated: PieceRecord = {
    ...existing,
    isDemoSeed: Boolean(DEMO_SEEDS[normalized]),
    productSubcategory:
      patch.productSubcategory === null
        ? undefined
        : patch.productSubcategory !== undefined
        ? patch.productSubcategory
        : existing.productSubcategory,
    suggestedPriceUsdc:
      patch.suggestedPriceUsdc === null
        ? undefined
        : patch.suggestedPriceUsdc !== undefined
        ? patch.suggestedPriceUsdc
        : existing.suggestedPriceUsdc,
    artisanRegistryId:
      patch.artisanRegistryId === null
        ? undefined
        : patch.artisanRegistryId !== undefined
        ? patch.artisanRegistryId.trim() || undefined
        : existing.artisanRegistryId,
    passport: {
      ...existing.passport,
      transcriptEs:
        patch.transcriptEs !== undefined
          ? patch.transcriptEs
          : existing.passport.transcriptEs,
      translations: {
        en:
          patch.en !== undefined
            ? patch.en
            : existing.passport.translations.en,
        pt:
          patch.pt !== undefined
            ? patch.pt
            : existing.passport.translations.pt,
      },
      craftMetadata: {
        ...existing.passport.craftMetadata,
        title:
          patch.title !== undefined
            ? patch.title
            : existing.passport.craftMetadata.title,
        artisanMentionedName:
          patch.artisanMentionedName !== undefined
            ? patch.artisanMentionedName
            : existing.passport.craftMetadata.artisanMentionedName,
        localityOrRegion:
          patch.localityOrRegion !== undefined
            ? patch.localityOrRegion
            : existing.passport.craftMetadata.localityOrRegion,
        category:
          patch.category !== undefined
            ? patch.category
            : existing.passport.craftMetadata.category,
        technique:
          patch.technique !== undefined
            ? patch.technique
            : existing.passport.craftMetadata.technique,
        materials:
          patch.materials !== undefined
            ? patch.materials
            : existing.passport.craftMetadata.materials,
        estimatedMakingTime:
          patch.estimatedMakingTime !== undefined
            ? patch.estimatedMakingTime
            : existing.passport.craftMetadata.estimatedMakingTime,
      },
    },
  };

  if (isVercelBlobEnabled()) {
    if (existing.isDemoSeed) {
      const seedAudio =
        DEMO_SEEDS[normalized]?.().audio || generateSeedDemoWavBuffer();
      return savePieceWithMedia({
        record: updated,
        audioBuffer: seedAudio,
        audioExt: "wav",
      });
    }
    await put(
      `pieces/${normalized}/piece.json`,
      JSON.stringify(updated, null, 2),
      {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      }
    );
    return updated;
  }

  if (existing.isDemoSeed) {
    const seedAudio =
      DEMO_SEEDS[normalized]?.().audio || generateSeedDemoWavBuffer();
    return savePieceWithMedia({
      record: updated,
      audioBuffer: seedAudio,
      audioExt: "wav",
    });
  }

  const root = await getStorageRoot();
  const pieceDir = path.join(root, "pieces", normalized);
  await fs.mkdir(pieceDir, { recursive: true });
  await fs.writeFile(
    path.join(pieceDir, "piece.json"),
    JSON.stringify(updated, null, 2),
    "utf-8"
  );
  return updated;
}

export async function deletePieceById(id: string): Promise<boolean> {
  const normalized = id.trim().toLowerCase();
  if (DEMO_SEEDS[normalized]) {
    // Las piezas semilla demostrativas no se borran definitivamente, pero si tenían copia guardada vuelve al seed limpio
  }

  if (isVercelBlobEnabled()) {
    const { blobs } = await list({ prefix: `pieces/${normalized}/` });
    if (blobs.length === 0) return false;
    await del(blobs.map((b) => b.url));
    return true;
  }

  const root = await getStorageRoot();
  const pieceDir = path.join(root, "pieces", normalized);
  try {
    await fs.rm(pieceDir, { recursive: true, force: true });
    return true;
  } catch {
    return false;
  }
}

export async function getPieceTtsBuffer(
  id: string,
  lang: "en" | "pt"
): Promise<Buffer | null> {
  const normalized = id.trim().toLowerCase();
  if (isVercelBlobEnabled()) {
    const data = await readPrivateBlobBuffer(
      `pieces/${normalized}/tts_${lang}.mp3`
    );
    return data ? data.buffer : null;
  }
  const root = await getStorageRoot();
  try {
    return await fs.readFile(
      path.join(root, "pieces", normalized, `tts_${lang}.mp3`)
    );
  } catch {
    return null;
  }
}

export async function savePieceTtsBuffer(
  id: string,
  lang: "en" | "pt",
  mp3Buffer: Buffer
): Promise<void> {
  const normalized = id.trim().toLowerCase();
  if (isVercelBlobEnabled()) {
    await put(`pieces/${normalized}/tts_${lang}.mp3`, mp3Buffer, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "audio/mpeg",
    });
    return;
  }
  const root = await getStorageRoot();
  const pieceDir = path.join(root, "pieces", normalized);
  await fs.mkdir(pieceDir, { recursive: true });
  await fs.writeFile(path.join(pieceDir, `tts_${lang}.mp3`), mp3Buffer);
}

const pieceWriteLocks = new Map<string, Promise<void>>();

async function withPieceWriteLock<T>(
  pieceId: string,
  fn: () => Promise<T>
): Promise<T> {
  const key = pieceId.trim().toLowerCase();
  const previous = pieceWriteLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  pieceWriteLocks.set(
    key,
    previous.then(() => current)
  );
  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (pieceWriteLocks.get(key) === current) {
      pieceWriteLocks.delete(key);
    }
  }
}

export async function appendSupportReceipt(
  receipt: SupportReceiptRecord
): Promise<void> {
  return withPieceWriteLock(receipt.pieceId, async () => appendSupportReceiptInner(receipt));
}

async function appendSupportReceiptInner(
  receipt: SupportReceiptRecord
): Promise<void> {
  if (isVercelBlobEnabled()) {
    await put(
      `receipts/${receipt.txHash}.json`,
      JSON.stringify(receipt, null, 2),
      {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      }
    );

    const piece = await getPieceById(receipt.pieceId);
    if (piece && !piece.isDemoSeed) {
      piece.supports = [receipt, ...(piece.supports || [])];
      await put(
        `pieces/${piece.id}/piece.json`,
        JSON.stringify(piece, null, 2),
        {
          access: "private",
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: "application/json",
        }
      );
    } else if (piece && piece.isDemoSeed) {
      const seedAudio =
        DEMO_SEEDS[piece.id]?.().audio || generateSeedDemoWavBuffer();
      await savePieceWithMedia({
        record: {
          ...piece,
          isDemoSeed: false,
          supports: [receipt, ...(piece.supports || [])],
        },
        audioBuffer: seedAudio,
        audioExt: "wav",
      });
    }
    return;
  }

  const root = await getStorageRoot();
  const receiptPath = path.join(root, "receipts", `${receipt.txHash}.json`);
  await fs.writeFile(receiptPath, JSON.stringify(receipt, null, 2), "utf-8");

  const piece = await getPieceById(receipt.pieceId);
  if (piece && !piece.isDemoSeed) {
    piece.supports = [receipt, ...(piece.supports || [])];
    const pieceDir = path.join(root, "pieces", piece.id);
    await fs.writeFile(
      path.join(pieceDir, "piece.json"),
      JSON.stringify(piece, null, 2),
      "utf-8"
    );
  } else if (piece && piece.isDemoSeed) {
    const seedAudio = DEMO_SEEDS[piece.id]?.().audio || generateSeedDemoWavBuffer();
    await savePieceWithMedia({
      record: {
        ...piece,
        isDemoSeed: false,
        supports: [receipt, ...(piece.supports || [])],
      },
      audioBuffer: seedAudio,
      audioExt: "wav",
    });
  }
}

export async function getLocalReceiptByHash(
  txHash: string
): Promise<SupportReceiptRecord | null> {
  if (isVercelBlobEnabled()) {
    const blobData = await readPrivateBlobBuffer(`receipts/${txHash}.json`);
    if (!blobData) return null;
    try {
      return JSON.parse(blobData.buffer.toString("utf-8")) as SupportReceiptRecord;
    } catch {
      return null;
    }
  }

  const root = await getStorageRoot();
  try {
    const raw = await fs.readFile(
      path.join(root, "receipts", `${txHash}.json`),
      "utf-8"
    );
    return JSON.parse(raw) as SupportReceiptRecord;
  } catch {
    return null;
  }
}
