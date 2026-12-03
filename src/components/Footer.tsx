import { LogoMark } from "@/components/Logo";
import { ERC8004 } from "@/lib/chain";

export function Footer() {
  return (
    <footer className="bg-forest text-paper">
      <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-5 py-12 sm:grid-cols-3">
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
  );
}
