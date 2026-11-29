import type { Metadata } from "next";
import { Cormorant_Garamond, Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { HeaderAuthNav } from "@/components/HeaderAuthNav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const editorialSerif = Cormorant_Garamond({
  variable: "--font-editorial",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Trama Viva · Exposición Artesanal & Memoria Oral de Salta",
  description:
    "Pasaporte oral verificable, doblaje IA trilingüe y liquidación atómica en USDC sobre Stellar Soroban para artesanos y salas colectivas de Salta.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${editorialSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F6F0E6] text-[#191411] selection:bg-[#A64429]/20">
        <HeaderAuthNav />

        <main className="flex-1">{children}</main>

        <footer className="no-print mt-12 border-t border-[#DDD0BE] bg-[#EDE3D4] py-8 text-xs text-[#5E4F42]">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-3 sm:px-6">
            <div>
              <p className="font-serif text-xl font-bold text-[#191411]">
                Trama Viva · Salta
              </p>
              <p className="mt-1 leading-relaxed">
                Patrimonio oral vivo y liquidación programable sin intermediarios
                para salas asociativas y ferias artesanales del NOA.
              </p>
            </div>

            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A5338]">
                Accesos directos
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 font-medium">
                <Link href="/" className="hover:text-[#9E3520] hover:underline">
                  Exposición
                </Link>
                <Link href="/sala" className="hover:text-[#9E3520] hover:underline">
                  Panel de Sala
                </Link>
                <Link href="/artesana" className="hover:text-[#9E3520] hover:underline">
                  Retiro Artesano
                </Link>
                <Link href="/etiquetas" className="hover:text-[#9E3520] hover:underline">
                  Etiquetas A4
                </Link>
                <Link href="/validacion" className="hover:text-[#9E3520] hover:underline">
                  Validación Salta
                </Link>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#23533D]">
                Stellar Soroban Testnet · Circle USDC SAC
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#6E5E50]">
                Contrato CDK6FD…SYIDR · Fondos demostrativos sin valor comercial
              </p>
              <p className="mt-1 text-[11px] text-[#7D6C5E]">
                Alineado a Ley Prov. N° 7.237 y Ord. Mun. N° 14.456
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
