"use client";
import { use } from "react";
import { StatusScreen } from "@/components/Status";
import { Eyebrow, Page, row } from "@/components/ui";
import { copy } from "@/lib/copy";
import { naira, short, useEvent, usd } from "@/components/useEvent";

export default function Board({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id, 2000);
  if (!data) return error ? <StatusScreen message={error} /> : <StatusScreen message={copy.loading} loading />;
  const totalNgn = data.sprays.reduce((s, x) => s + (x.amountNgn ?? 0), 0);
  const paid = data.vendors.filter((v) => v.paidTx).length;

  return (
    <Page>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Eyebrow>{data.event.name}</Eyebrow>
          <h1 className="mt-2 font-display text-5xl font-[450] leading-tight sm:text-[71px]">{data.event.celebrantName}</h1>
        </div>
        <div className="sm:text-right">
          <p className="font-display text-6xl font-[450] leading-none text-net sm:text-[71px]">{naira(totalNgn)}</p>
          <p className="mt-2 text-base text-graphite">
            ${usd(data.totals.usdt)} from {data.totals.count} {data.totals.count === 1 ? "spray" : "sprays"}
          </p>
        </div>
      </header>

      <div className="mt-12 grid gap-10 md:grid-cols-3">
        <section className="md:col-span-2">
          <Eyebrow>SPRAYS</Eyebrow>
          <ul className="mt-3">
            {data.sprays.length === 0 && <li className="border-t border-rule py-6 text-graphite">{copy.boardEmpty}</li>}
            {data.sprays.slice(0, 30).map((s) => (
              <li key={s.id} className={`${row} text-lg`}>
                <span>
                  {s.displayName} <span className="font-mono text-sm text-steel">{short(s.fromWallet)}</span>
                </span>
                <span className="font-semibold">{s.amountNgn ? naira(s.amountNgn) : `$${usd(s.amountUsdt)}`}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="self-start rounded-lg bg-ice p-6">
          <Eyebrow>
            VENDORS {paid}/{data.vendors.length} PAID
          </Eyebrow>
          <ul className="mt-3">
            {data.vendors.map((v) => (
              <li key={v.id} className="border-t border-rule py-3 first:border-t-0">
                <div className="flex justify-between font-medium">
                  <span>{v.name}</span>
                  <span>{naira(v.amountNgn)}</span>
                </div>
                <p className={`text-sm ${v.paidTx ? "font-semibold text-net" : "text-steel"}`}>{v.paidTx ? `✓ ${copy.vendorPaid}` : copy.vendorUnpaid}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Page>
  );
}
