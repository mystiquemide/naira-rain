import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Manrope } from "next/font/google";
import { Logo, LogoMark } from "@/components/Logo";
import { btnSm, btnOutlineSm } from "@/components/ui";
import { ERC8004 } from "@/lib/chain";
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
                <a href={`/e/${process.env.DEMO_EVENT_ID}`} className={`${btnSm} hidden sm:inline-flex`}>
                  Try the demo
                </a>
              )}
            </div>
          </nav>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="bg-forest text-paper">
          <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-5 py-12 sm:grid-cols-3 sm:border-t-0">
            <div>
              <LogoMark size={24} />
              <p className="mt-3 text-base font-semibold">Naira Rain</p>
              <p className="mt-2 text-sm font-[330] text-paper/60">Dollars from the guests, naira for the celebrant, vendors paid by an agent. All on Celo.</p>
            </div>
            <div>
              <p className="text-sm font-semibold">Product</p>
              <ul className="mt-2 space-y-1 text-sm font-[330] text-paper/60">
                <li>
                  <a className="hover:text-paper" href="/agent">
                    The agent
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold">Onchain</p>
              <ul className="mt-2 space-y-1 text-sm font-[330] text-paper/60">
                <li>
                  <a className="hover:text-paper" href={`https://celoscan.io/token/${ERC8004.identity}?a=10223`} target="_blank" rel="noreferrer">
                    Agent identity #10223
                  </a>
                </li>
                <li>Celo mainnet</li>
              </ul>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
