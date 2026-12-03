"use client";
import { use } from "react";
import { StatusScreen } from "@/components/Status";
import { copy, tidy } from "@/lib/copy";
import { addressUrl, txUrl } from "@/lib/chain";
import { naira, short, useEvent } from "@/components/useEvent";

export default function Proof({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id, 4000);
  if (!data) return error ? <StatusScreen message={error} /> : <StatusScreen message={copy.loading} loading />;
  const exp = data.session ? new Date(data.session.expiry * 1000).toUTCString() : null;

  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="text-3xl font-bold">What the agent did</h1>
      <p className="mt-2 text-white/70">Every step below is a real Celo transaction. The agent only holds a spend-capped session, never the celebrant's keys.</p>

      <section className="mt-6 rounded-2xl bg-white/10 p-5 text-sm">
        <p>Celebrant wallet: <a className="underline" href={addressUrl(data.event.wallet)} target="_blank" rel="noreferrer">{short(data.event.wallet)}</a></p>
        <p className="mt-1">Session: {data.session ? (data.session.revoked ? copy.sessionRevoked : `Active until ${exp}`) : copy.sessionMissing}</p>
        <p className="mt-1">Limits: calls only to USD₮, cNGN and the Textile reactor, daily spend caps, one-transaction revoke.</p>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-xl font-semibold">Agent log</h2>
        <ul className="space-y-2">
          {data.runs.length === 0 && <li className="text-white/70">{copy.proofEmpty}</li>}
          {data.runs.map((r) => (
            <li key={r.id} className="rounded-xl bg-white/10 px-4 py-3">
              <p><span className="font-semibold capitalize">{r.kind.replace("_", " ")}</span> <span className={r.status === "ok" ? "text-emerald-300" : "text-amber-200"}>{r.status}</span></p>
              <p className="text-sm text-white/70">{tidy(r.detail)}</p>
              {r.txHash && <a className="text-sm underline" href={txUrl(r.txHash)} target="_blank" rel="noreferrer">{short(r.txHash)}</a>}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-xl font-semibold">Vendors</h2>
        <ul className="space-y-2">
          {data.vendors.map((v) => (
            <li key={v.id} className="flex justify-between rounded-xl bg-white/10 px-4 py-3">
              <span>{v.name} {naira(v.amountNgn)}</span>
              {v.paidTx && v.paidTx.startsWith("0x") ? <a className="underline" href={txUrl(v.paidTx)} target="_blank" rel="noreferrer">Paid</a> : <span className="text-white/70">{copy.vendorUnpaid}</span>}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
