import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Manrope } from "next/font/google";
import { Logo } from "@/components/Logo";
import { btnSm, btnOutlineSm } from "@/components/ui";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["500"], variable: "--font-plex-mono" });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Naira Rain",
  description: "Spray dollars at the party. The celebrant gets naira, an agent pays the vendors.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable} ${plex.variable}`}>
      <body className="flex min-h-screen flex-col bg-paper antialiased">
        <header className="relative z-10 bg-paper shadow-[0_20px_25px_-5px_rgb(0_0_0/0.04),0_8px_10px_-6px_rgb(0_0_0/0.04)]">
          <nav className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5" aria-label="Main">
            <a href="/" aria-label="Naira Rain home">
              <Logo />
            </a>
            <div className="flex items-center gap-2">
              <a href="/agent" className={btnOutlineSm}>
                The agent
              </a>
              {process.env.DEMO_EVENT_ID && (
                <a href="/spray" className={`${btnSm} hidden sm:inline-flex`}>
                  Try the demo
                </a>
              )}
            </div>
          </nav>
        </header>
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
