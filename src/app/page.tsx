import { Footer } from "@/components/Footer";
import { Rail } from "@/components/Rail";
import { Eyebrow, btn, btnOutline, btnSm } from "@/components/ui";

const steps = [
  { tag: "01 SPRAY", title: "Guests send dollars", body: "Scan the QR code, pick an amount in naira, confirm in MiniPay. The guest pays in USD₮ and sees their name on the board." },
  { tag: "02 CONVERT", title: "The agent buys naira", body: "The celebrant picks the naira share. The agent swaps that part for cNGN on Textile FX and leaves the rest in dollars." },
  { tag: "03 PAY", title: "Vendors get paid", body: "The DJ and the MC are paid in cNGN straight from the agent. Each payment is a transaction anyone can open on Celoscan." },
];

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <>
      <main>
      <section className="grid-paper border-b border-rule">
        <div className="mx-auto max-w-[1200px] px-5 pb-12 pt-20 text-center sm:pt-[152px]">
          <h1 className="mx-auto max-w-3xl font-display text-5xl font-[450] leading-[1.1] sm:text-[71px]">Spray dollars. Pay the party in naira.</h1>
          <p className="mx-auto mt-5 max-w-xl text-base font-[360] text-ink/80">
            Guests spray USD₮ from MiniPay. The celebrant gets naira, and an agent pays the DJ and MC from a spend-capped session the celebrant can switch off.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a className={btn} href="/try">
              Try it with your own party
            </a>
            <a className={btnOutline} href="/agent">
              See the agent
            </a>
          </div>
          <p className="mt-12 font-mono text-sm font-medium text-steel">HOW THE MONEY FLOWS</p>
          <div className="mx-auto mt-3 max-w-4xl bg-paper/80">
            <Rail />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 py-14">
        <Eyebrow>HOW IT WORKS</Eyebrow>
        <h2 className="mt-2 max-w-2xl font-display text-[32px] font-[450] leading-tight">Three steps, every one a transaction on Celo</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <article key={s.tag} className="rounded-lg bg-ice p-6">
              <Eyebrow>{s.tag}</Eyebrow>
              <h3 className="mt-2 font-display text-[21px] font-normal leading-snug">{s.title}</h3>
              <p className="mt-2 text-base font-[360] text-graphite">{s.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pb-14">
        <Eyebrow>THE REAL THING</Eyebrow>
        <h2 className="mt-2 max-w-2xl font-display text-[32px] font-[450] leading-tight">What guests and the agent see on Celo mainnet</h2>
        <div className="mt-8 grid items-start gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
          <figure>
            <img src="/screens/spray.png" width={430} height={860} loading="lazy" alt="The spray page on a phone: pick an amount in naira and see the dollar price at today's rate" className="w-full rounded-lg border border-edge" />
            <figcaption className="mt-2 text-sm text-steel">A guest picks naira and pays in USD₮.</figcaption>
          </figure>
          <figure>
            <img src="/screens/proof.png" width={1200} height={800} loading="lazy" alt="The proof page: the agent's conversion and vendor payouts, each with a transaction link, and both vendors marked paid" className="w-full rounded-lg border border-edge" />
            <figcaption className="mt-2 text-sm text-steel">The agent converts, then pays the DJ and MC. Every line links to its transaction.</figcaption>
          </figure>
        </div>
        <p className="mt-6 max-w-3xl text-sm text-steel">
          USD₮ is the dollar stablecoin guests pay with. cNGN is a naira stablecoin. ERC-8004 is the onchain standard that gives the agent a public identity. Textile FX is the exchange that swaps one for the other.
        </p>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pb-12">
        <div className="flex flex-col gap-6 rounded-lg bg-ice p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <p className="whitespace-nowrap font-display text-5xl font-[450] leading-none sm:text-[56px]">Agent #10223</p>
          <p className="max-w-md text-base font-[360] text-graphite">
            Registered on the ERC-8004 identity registry on Celo. Every transaction the agent sends carries the hackathon tag, and the agent page reads it back from the chain.
          </p>
          <a className={`${btnSm} shrink-0 self-start sm:self-center`} href="/agent">
            See every transaction
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 pb-16">
        <div className="rounded-lg bg-plum p-6 text-paper sm:p-10">
          <Eyebrow light>LIMITS</Eyebrow>
          <h2 className="mt-2 max-w-2xl font-display text-[32px] font-[450] leading-tight">The agent works inside a fence</h2>
          <ul className="mt-5 grid gap-3 text-base font-[360] text-paper/90 sm:grid-cols-2">
            <li>It can only call USD₮, cNGN and the exchange.</li>
            <li>It has a daily spend cap per token and an expiry date.</li>
            <li>The celebrant revokes it in one transaction.</li>
            <li>It can't limit who gets paid onchain, so the agent checks the vendor list itself before it signs.</li>
          </ul>
        </div>
      </section>
      </main>
      <Footer />
    </>
  );
}
