import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Manrope } from "next/font/google";
import { Logo } from "@/components/Logo";
import { btnSm, btnOutlineSm } from "@/components/ui";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["500"], variable: "--font-plex-mono" });

export const dynamic = "force-dynamic";

const SITE = "https://nairarain.midelabs.xyz";
const DESCRIPTION = "Guests spray dollars at the party, the celebrant gets naira, and an onchain agent pays the DJ and MC. Live on Celo.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Naira Rain", template: "%s | Naira Rain" },
  description: DESCRIPTION,
  openGraph: { title: "Naira Rain", description: DESCRIPTION, url: SITE, siteName: "Naira Rain", type: "website" },
  twitter: { card: "summary_large_image", title: "Naira Rain", description: DESCRIPTION },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable} ${plex.variable}`}>
      <body className="flex min-h-screen flex-col bg-paper antialiased">
        <a href="#content" className="sr-only z-20 bg-ink px-3 py-2 text-sm font-semibold text-paper focus:not-sr-only focus:absolute focus:left-2 focus:top-2">
          Skip to content
        </a>
        <header className="relative z-10 bg-paper shadow-[0_20px_25px_-5px_rgb(0_0_0/0.04),0_8px_10px_-6px_rgb(0_0_0/0.04)]">
          <nav className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5" aria-label="Main">
            <a href="/" aria-label="Naira Rain home">
              <Logo />
            </a>
            <div className="flex items-center gap-2">
              <a href="https://github.com/mystiquemide/naira-rain" target="_blank" rel="noreferrer" className={`${btnOutlineSm} hidden sm:inline-flex`}>
                GitHub
              </a>
              <a href="/agent" className={btnOutlineSm}>
                The agent
              </a>
              <a href="/try" className={btnSm}>
                Try it
              </a>
            </div>
          </nav>
        </header>
        <div id="content" className="flex-1">
          {children}
        </div>
      </body>
    </html>
  );
}
