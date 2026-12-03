export default function Home() {
  const demo = process.env.DEMO_EVENT_ID;
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-5 p-6 text-center">
      <h1 className="text-6xl font-bold">Naira Rain</h1>
      <p className="text-xl text-white/80">Spray dollars at the party. The celebrant gets naira, and an agent pays the vendors.</p>
      <p className="text-white/60">
        Guests spray USD₮ from MiniPay. The agent converts the naira share on Textile FX and pays the DJ and MC from a
        spend-capped, revocable Altana session. Every step is a tagged transaction on Celo.
      </p>
      {demo && (
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <a className="rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-emerald-950" href={`/e/${demo}`}>
            Spray at the demo
          </a>
          <a className="rounded-xl bg-white/10 px-5 py-3 font-semibold" href={`/e/${demo}/board`}>
            Live board
          </a>
          <a className="rounded-xl bg-white/10 px-5 py-3 font-semibold" href={`/e/${demo}/proof`}>
            Agent proof
          </a>
        </div>
      )}
    </main>
  );
}
