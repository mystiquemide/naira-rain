"use client";
import { use, useState } from "react";
import { StatusScreen } from "@/components/Status";
import { PracticeBanner, group, inputCls, parseNaira, useRate } from "@/components/Practice";
import { useEvent, usd } from "@/components/useEvent";
import { Eyebrow, Page, btn, btnOutline, row } from "@/components/ui";
import { copy, naira } from "@/lib/copy";
import { usdtForNaira } from "@/lib/money";

const PRESETS = [5000, 10000, 20000, 50000, 100000, 500000];
const MAX = 1_000_000;

export default function PracticeSpray({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id);
  const { rate, failed, retry } = useRate();
  const [amount, setAmount] = useState(10000);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function spray() {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`/api/try/${id}/spray`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ displayName: name.trim(), amountNgn: amount }),
      });
      if (!res.ok) setMsg((await res.json()).error ?? "That didn't go through. Try again.");
    } catch {
      setMsg(copy.offline);
    }
    setBusy(false);
  }

  if (error && !data) return <StatusScreen message={error} />;
  if (!data) return <StatusScreen message={copy.loading} loading />;
  const { event } = data;
  const over = event.status === "done";
  const valid = amount >= 100 && amount <= MAX;
  const price = rate && valid ? usdtForNaira(amount, rate) : null;
  const sprayedNgn = data.sprays.reduce((s, x) => s + (x.amountNgn ?? 0), 0);

  return (
    <Page narrow>
      <PracticeBanner />
      <Eyebrow>{event.name}</Eyebrow>
      <h1 className="mt-2 font-display text-5xl font-[450] leading-[1.1]">Spray {event.celebrantName}</h1>
      <p className="mt-3 text-base font-[360] text-graphite">
        {naira(sprayedNgn)} sprayed so far, from {data.totals.count} {data.totals.count === 1 ? "spray" : "sprays"}.
      </p>

      {over ? (
        <div className="mt-8 rounded-lg bg-ice p-6">
          <p className="font-display text-3xl font-[450]">The agent has settled this party.</p>
          <a className={`${btn} mt-5 w-full`} href={`/try/${id}/agent`}>
            See what the agent did
          </a>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-semibold">{copy.nameLabel}</label>
            <input id="name" className={inputCls} placeholder="For example, Auntie Ngozi" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <p className="text-sm font-semibold" id="amt">Amount</p>
            <div className="mt-1 grid grid-cols-3 gap-2" role="group" aria-labelledby="amt">
              {PRESETS.map((n) => (
                <button key={n} type="button" aria-pressed={amount === n} onClick={() => setAmount(n)} className={`rounded-[2px] border px-2 py-2 text-sm font-semibold ${amount === n ? "border-ink bg-ink text-paper" : "border-edge bg-paper text-ink hover:bg-ice"}`}>
                  {naira(n)}
                </button>
              ))}
            </div>
            <label htmlFor="custom" className="mt-3 block text-sm font-semibold">Or type your own, up to {naira(MAX)}</label>
            <input id="custom" inputMode="numeric" className={inputCls} placeholder="₦" value={group(amount)} onChange={(e) => setAmount(Math.min(parseNaira(e.target.value), MAX))} />
            <p className="mt-1 text-sm text-steel" aria-live="polite">
              {price ? `About $${usd(price)} at today's rate` : failed ? copy.rateFailed : copy.rateLoading}
            </p>
            {failed && (
              <button type="button" className="mt-1 text-sm font-semibold underline" onClick={retry}>
                Try again
              </button>
            )}
          </div>
          <button className={`${btn} w-full`} disabled={busy || !price} onClick={spray}>
            {busy ? "Spraying" : valid ? `Spray ${naira(amount)}` : "Pick an amount"}
          </button>
          {msg && (
            <p className="text-sm font-semibold" role="alert">
              {msg}
            </p>
          )}
          <a className={`${btnOutline} w-full`} href={`/try/${id}/agent`}>
            Done spraying? Run the agent
          </a>
        </div>
      )}

      <h2 className="mt-12 font-display text-[21px] font-normal">Who sprayed</h2>
      <div className="mt-2">
        {data.sprays.length === 0 && <p className="border-t border-rule py-3 text-graphite">{copy.boardEmpty.replace("Scan the QR code and be", "Be")}</p>}
        {data.sprays.slice(0, 20).map((s) => (
          <div key={s.id} className={row}>
            <span className="font-semibold">{s.displayName}</span>
            <span className="text-graphite">{naira(s.amountNgn ?? 0)}</span>
          </div>
        ))}
      </div>
    </Page>
  );
}
