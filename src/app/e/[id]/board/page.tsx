"use client";
import { use } from "react";
import { StatusScreen } from "@/components/Status";
import { copy } from "@/lib/copy";
import { naira, short, useEvent, usd } from "@/components/useEvent";

export default function Board({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id, 2000);
  if (!data) return error ? <StatusScreen message={error} /> : <StatusScreen message={copy.loading} loading />;
  const totalNgn = data.sprays.reduce((s, x) => s + (x.amountNgn ?? 0), 0);
  const paid = data.vendors.filter((v) => v.paidTx).length;

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-widest text-emerald-200/80">{data.event.name}</p>
          <h1 className="text-5xl font-bold">{data.event.celebrantName}</h1>
        </div>
        <div className="text-right">
          <p className="text-6xl font-bold text-emerald-300">{naira(totalNgn)}</p>
          <p className="text-white/70">${usd(data.totals.usdt)} from {data.totals.count} sprays</p>
        </div>
      </header>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <section className="md:col-span-2">
          <h2 className="mb-3 text-xl font-semibold">Sprays</h2>
          <ul className="space-y-2">
            {data.sprays.length === 0 && <li className="text-white/70">{copy.boardEmpty}</li>}
            {data.sprays.slice(0, 30).map((s) => (
              <li key={s.id} className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-3 text-lg">
                <span>{s.displayName} <span className="text-sm text-white/70">{short(s.fromWallet)}</span></span>
                <span className="font-semibold">{s.amountNgn ? naira(s.amountNgn) : `$${usd(s.amountUsdt)}`}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-3 text-xl font-semibold">Vendors {paid}/{data.vendors.length} paid</h2>
          <ul className="space-y-2">
            {data.vendors.map((v) => (
              <li key={v.id} className="rounded-xl bg-white/10 px-4 py-3">
                <div className="flex justify-between"><span>{v.name}</span><span>{naira(v.amountNgn)}</span></div>
                <p className={`text-sm ${v.paidTx ? "text-emerald-300" : "text-white/70"}`}>{v.paidTx ? copy.vendorPaid : copy.vendorUnpaid}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
