"use client";
import { useEffect, useState } from "react";
import { StatusScreen } from "@/components/Status";
import { addressUrl, txUrl } from "@/lib/chain";
import { copy, naira, usdFrom } from "@/lib/copy";

type View = {
  agent: { id: string; wallet: string; name: string; registry: string };
  tag: string;
  totals: { transactions: number; vendorsPaid: number; nairaPaid: number; sprays: number; usdtSprayed: string };
  rows: { id: string; kind: string; detail: string; txHash: string; createdAt: string; eventName: string; tagged: boolean }[];
};

const KIND: Record<string, string> = { convert: "Converted", payout: "Paid vendor", policy_block: "Blocked", error: "Error" };

export default function AgentPage() {
  const [data, setData] = useState<View | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stop = false;
    const load = () =>
      fetch("/api/agent", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => !stop && (setData(d), setFailed(false)))
        .catch(() => !stop && setFailed(true));
    load();
    const t = setInterval(load, 8000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, []);

  if (!data) return <StatusScreen message={failed ? copy.offline : copy.loading} loading={!failed} />;
  const { agent, totals, rows } = data;

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <p className="text-sm uppercase tracking-widest text-emerald-200">The agent</p>
      <h1 className="text-4xl font-bold">{agent.name}</h1>
      <p className="mt-2 max-w-2xl text-white/80">
        One wallet does all the work. It holds a spend-capped session from the host, can only call the dollar token, the naira token and the exchange, and every
        transaction it sends carries the hackathon tag.
      </p>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <Fact label="Identity (ERC-8004)" value={`Agent #${agent.id}`} href={`https://celoscan.io/token/${agent.registry}?a=${agent.id}`} />
        <Fact label="Agent wallet" value={`${agent.wallet.slice(0, 8)}...${agent.wallet.slice(-6)}`} href={addressUrl(agent.wallet)} />
        <Fact label="Attribution tag" value={data.tag || "not set"} />
        <Fact label="Network" value="Celo mainnet" />
      </dl>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <Stat label="Agent transactions" value={String(totals.transactions)} />
        <Stat label="Sprays received" value={String(totals.sprays)} sub={usdFrom(totals.usdtSprayed)} />
        <Stat label="Vendors paid" value={String(totals.vendorsPaid)} />
        <Stat label="Naira paid out" value={naira(totals.nairaPaid)} />
      </div>

      <h2 className="mt-10 text-2xl font-semibold">Every transaction</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-white/70">
            <tr>
              <th className="py-2 pr-4 font-medium">When</th>
              <th className="py-2 pr-4 font-medium">What</th>
              <th className="py-2 pr-4 font-medium">Event</th>
              <th className="py-2 pr-4 font-medium">Tag</th>
              <th className="py-2 font-medium">Transaction</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-white/70">
                  {copy.proofEmpty}
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-white/10">
                <td className="py-2 pr-4 text-white/80">{new Date(r.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                <td className="py-2 pr-4">
                  {KIND[r.kind] ?? r.kind}: <span className="text-white/80">{r.detail}</span>
                </td>
                <td className="py-2 pr-4 text-white/80">{r.eventName}</td>
                <td className="py-2 pr-4">{r.tagged ? "✓ Tagged" : "Not tagged"}</td>
                <td className="py-2">
                  <a className="underline" href={txUrl(r.txHash)} target="_blank" rel="noreferrer">
                    {r.txHash.slice(0, 8)}...
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-10 rounded-2xl bg-white/10 p-5">
        <h2 className="text-xl font-semibold">What the limits can and can't do</h2>
        <p className="mt-2 text-white/80">
          The session limits which contracts the agent may call, how much it may spend per day, and when it expires. The host can switch it off in one transaction.
          The session cannot limit who receives a payment onchain, so the list of vendors it may pay is enforced by the agent itself before it signs.
        </p>
      </section>
    </main>
  );
}

function Fact({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4">
      <dt className="text-sm text-white/70">{label}</dt>
      <dd className="mt-1 text-lg font-semibold">
        {href ? (
          <a className="underline" href={href} target="_blank" rel="noreferrer">
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white/10 p-4">
      <p className="text-sm text-white/70">{label}</p>
      <p className="mt-1 text-3xl font-bold text-emerald-300">{value}</p>
      {sub && <p className="text-sm text-white/70">{sub}</p>}
    </div>
  );
}
