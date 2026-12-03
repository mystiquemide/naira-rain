"use client";
import { useEffect, useState } from "react";
import { StatusScreen } from "@/components/Status";
import { Chip, Eyebrow, Page, Stat } from "@/components/ui";
import { addressUrl, txUrl } from "@/lib/chain";
import { copy, naira, tidy, usdFrom, when } from "@/lib/copy";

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
    <Page>
      <Eyebrow>THE AGENT</Eyebrow>
      <h1 className="mt-2 font-display text-5xl font-[450] leading-tight sm:text-[71px]">{agent.name}</h1>
      <p className="mt-3 max-w-2xl text-base font-[360] text-graphite">
        One wallet does all the work. It holds a spend-capped session from the host, can only call the dollar token, the naira token and the exchange, and every
        transaction it sends carries the hackathon tag.
      </p>

      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Identity (ERC-8004)" value={`Agent #${agent.id}`} href={`https://celoscan.io/token/${agent.registry}?a=${agent.id}`} />
        <Fact label="Agent wallet" value={`${agent.wallet.slice(0, 8)}...${agent.wallet.slice(-6)}`} href={addressUrl(agent.wallet)} mono />
        <Fact label="Attribution tag" value={data.tag || "not set"} mono />
        <Fact label="Network" value="Celo mainnet" />
      </dl>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Agent transactions" value={String(totals.transactions)} />
        <Stat label="Sprays received" value={String(totals.sprays)} sub={usdFrom(totals.usdtSprayed)} />
        <Stat label="Vendors paid" value={String(totals.vendorsPaid)} />
        <Stat label="Naira paid out" value={naira(totals.nairaPaid)} />
      </div>

      <h2 className="mt-14 font-display text-[32px] font-[450] leading-tight">Every transaction</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-steel">
            <tr>
              <th className="py-2 pr-4 font-medium">When</th>
              <th className="py-2 pr-4 font-medium">What</th>
              <th className="hidden py-2 pr-4 font-medium sm:table-cell">Event</th>
              <th className="py-2 pr-3 font-medium">Tag</th>
              <th className="py-2 font-medium">Tx</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="border-t border-rule py-6 text-graphite">
                  {copy.proofEmpty}
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-rule align-top">
                <td className="py-3 pr-4 text-graphite">{when(r.createdAt)}</td>
                <td className="py-3 pr-4">
                  <span className="font-semibold">{KIND[r.kind] ?? r.kind}</span> <span className="text-graphite">{tidy(r.detail)}</span>
                </td>
                <td className="hidden py-3 pr-4 text-graphite sm:table-cell">{r.eventName}</td>
                <td className="py-3 pr-3">{r.tagged ? <Chip tone="green">✓ tagged</Chip> : <Chip>no tag</Chip>}</td>
                <td className="py-3">
                  <a className="font-mono underline" href={txUrl(r.txHash)} target="_blank" rel="noreferrer">
                    {r.txHash.slice(0, 8)}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-12 rounded-lg bg-plum p-6 text-paper sm:p-10">
        <Eyebrow light>LIMITS</Eyebrow>
        <h2 className="mt-2 font-display text-[32px] font-[450] leading-tight">What the limits can and can't do</h2>
        <p className="mt-3 max-w-2xl text-base text-paper/90">
          The session limits which contracts the agent may call, how much it may spend per day, and when it expires. The host can switch it off in one transaction.
          The session cannot limit who receives a payment onchain, so the list of vendors it may pay is enforced by the agent itself before it signs.
        </p>
      </section>
    </Page>
  );
}

function Fact({ label, value, href, mono }: { label: string; value: string; href?: string; mono?: boolean }) {
  return (
    <div className="rounded-lg bg-ice p-6">
      <dt className="text-sm text-steel">{label}</dt>
      <dd className={`mt-1 text-lg font-semibold ${mono ? "font-mono text-base" : ""}`}>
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
