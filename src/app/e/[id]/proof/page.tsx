"use client";
import { use } from "react";
import { StatusScreen } from "@/components/Status";
import { Chip, Eyebrow, Page, row } from "@/components/ui";
import { copy, tidy, when } from "@/lib/copy";
import { addressUrl, txUrl } from "@/lib/chain";
import { naira, short, useEvent } from "@/components/useEvent";

export default function Proof({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id, 4000);
  if (!data) return error ? <StatusScreen message={error} /> : <StatusScreen message={copy.loading} loading />;
  const session = data.session ? (data.session.revoked ? copy.sessionRevoked : `Active until ${when(data.session.expiry * 1000)}`) : copy.sessionMissing;

  return (
    <Page>
      <div className="max-w-2xl">
        <Eyebrow>{data.event.name}</Eyebrow>
        <h1 className="mt-2 font-display text-5xl font-[450] leading-tight">What the agent did</h1>
        <p className="mt-3 text-base font-[360] text-graphite">Every step below is a real Celo transaction. The agent only holds a spend-capped session, never the celebrant's keys.</p>
      </div>

      <section className="mt-8 grid gap-6 rounded-lg bg-ice p-6 text-sm sm:grid-cols-3">
        <div>
          <Eyebrow>CELEBRANT WALLET</Eyebrow>
          <a className="mt-1 inline-block font-mono underline" href={addressUrl(data.event.wallet)} target="_blank" rel="noreferrer">
            {short(data.event.wallet)}
          </a>
        </div>
        <div>
          <Eyebrow>SESSION</Eyebrow>
          <p className="mt-1">{session}</p>
        </div>
        <div>
          <Eyebrow>LIMITS</Eyebrow>
          <p className="mt-1">USD₮, cNGN and the exchange only. Daily spend caps. One-transaction revoke.</p>
        </div>
      </section>

      <div className="mt-12 grid gap-10 md:grid-cols-3">
        <section className="md:col-span-2">
          <Eyebrow>AGENT LOG</Eyebrow>
          <ul className="mt-3">
            {data.runs.length === 0 && <li className="border-t border-rule py-6 text-graphite">{copy.proofEmpty}</li>}
            {data.runs.map((r) => (
              <li key={r.id} className="border-t border-rule py-3">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold capitalize">{r.kind.replace("_", " ")}</span>
                  <Chip tone={r.status === "ok" ? "green" : "plain"}>{r.status === "ok" ? "OK" : r.status}</Chip>
                </p>
                <p className="mt-1 text-sm text-graphite">{tidy(r.detail)}</p>
                {r.txHash && (
                  <a className="mt-1 inline-block font-mono text-sm underline" href={txUrl(r.txHash)} target="_blank" rel="noreferrer">
                    {short(r.txHash)}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="self-start">
          <Eyebrow>VENDORS</Eyebrow>
          <ul className="mt-3">
            {data.vendors.map((v) => (
              <li key={v.id} className={row}>
                <span>
                  {v.name} <span className="text-steel">{naira(v.amountNgn)}</span>
                </span>
                {v.paidTx && v.paidTx.startsWith("0x") ? (
                  <a className="text-sm font-semibold text-net underline" href={txUrl(v.paidTx)} target="_blank" rel="noreferrer">
                    ✓ Paid
                  </a>
                ) : (
                  <span className="text-sm text-steel">{copy.vendorUnpaid}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Page>
  );
}
