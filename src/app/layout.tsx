import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Manrope } from "next/font/google";
import { ERC8004 } from "@/lib/chain";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["500"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: "Naira Rain",
  description: "Spray dollars at the party. The celebrant gets naira, an agent pays the vendors.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable} ${plex.variable}`}>
      <body className="flex min-h-screen flex-col bg-paper antialiased">
        <header className="border-b border-rule">
          <nav className="mx-auto flex h-14 w-full max-w-[1200px] items-center justify-between px-5" aria-label="Main">
            <a href="/" className="flex items-center gap-2 text-sm font-semibold">
              <span className="grid h-6 w-6 place-items-center bg-ink text-xs text-paper" aria-hidden="true">
                ₦
              </span>
              Naira Rain
            </a>
            <a href="/agent" className="rounded border border-ink px-2 py-1 text-sm font-semibold hover:bg-ice">
              The agent
            </a>
          </nav>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="bg-forest text-paper">
          <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-5 py-12 sm:grid-cols-3">
            <div>
              <p className="text-base font-semibold">Naira Rain</p>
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
