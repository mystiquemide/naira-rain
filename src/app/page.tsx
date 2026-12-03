import { Rail } from "@/components/Rail";
import { Eyebrow, btn, btnOutline } from "@/components/ui";

const steps = [
  { tag: "01 SPRAY", title: "Guests send dollars", body: "Scan the QR code, pick an amount in naira, confirm in MiniPay. The guest pays in USD₮ and sees their name on the board." },
  { tag: "02 CONVERT", title: "The agent buys naira", body: "The celebrant picks the naira share. The agent swaps that part for cNGN on Textile FX and leaves the rest in dollars." },
  { tag: "03 PAY", title: "Vendors get paid", body: "The DJ and the MC are paid in cNGN straight from the agent. Each payment is a transaction anyone can open on Celoscan." },
];

export default function Home() {
  const demo = process.env.DEMO_EVENT_ID;
  return (
    <>
      <section className="grid-paper border-b border-rule">
        <div className="mx-auto max-w-[1200px] px-5 pb-10 pt-14 text-center sm:pt-20">
          <h1 className="mx-auto max-w-3xl font-display text-5xl font-[450] leading-[1.1] sm:text-[71px]">Spray dollars. Pay the party in naira.</h1>
          <p className="mx-auto mt-5 max-w-xl text-base font-[360] text-ink/80">
            Guests spray USD₮ from MiniPay. The celebrant gets naira, and an agent pays the DJ and MC from a spend-capped session the celebrant can switch off.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {demo ? (
              <>
                <a className={btn} href={`/e/${demo}`}>
                  Spray at the demo
                </a>
                <a className={btnOutline} href={`/e/${demo}/board`}>
                  Live board
                </a>
              </>
            ) : (
              <a className={btn} href="/agent">
                See the agent
              </a>
            )}
          </div>
          <div className="mx-auto mt-12 max-w-4xl bg-paper/80">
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
    </>
  );
}
