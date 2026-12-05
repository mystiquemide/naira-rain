import { LogoMark } from "@/components/Logo";
import { ERC8004, addressUrl } from "@/lib/chain";

const AGENT_WALLET = "0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98";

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
              <a className="hover:text-paper" href="/try">
                Try it
              </a>
            </li>
            <li>
              <a className="hover:text-paper" href="/agent">
                The agent
              </a>
            </li>
            <li>
              <a className="hover:text-paper" href="https://github.com/mystiquemide/naira-rain" target="_blank" rel="noreferrer">
                Source code on GitHub
              </a>
            </li>
            <li>
              <a className="hover:text-paper" href="https://github.com/mystiquemide/naira-rain/issues" target="_blank" rel="noreferrer">
                Contact and issues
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
            <li>
              <a className="hover:text-paper" href={addressUrl(AGENT_WALLET)} target="_blank" rel="noreferrer">
                Agent wallet
              </a>
            </li>
            <li>Celo mainnet</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
