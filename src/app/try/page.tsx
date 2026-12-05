"use client";
import { useState } from "react";
import { Eyebrow, Page, btn, btnOutlineSm } from "@/components/ui";
import { group, inputCls, parseNaira, useRate } from "@/components/Practice";
import { naira } from "@/lib/copy";

type V = { name: string; role: string; amount: number };
const MAX = 1_000_000;

export default function Try() {
  const { rate } = useRate();
  const [party, setParty] = useState("");
  const [celebrant, setCelebrant] = useState("");
  const [date, setDate] = useState("");
  const [pct, setPct] = useState(60);
  const [vendors, setVendors] = useState<V[]>([
    { name: "", role: "DJ", amount: 150000 },
    { name: "", role: "MC", amount: 80000 },
  ]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const setV = (i: number, patch: Partial<V>) => setVendors((vs) => vs.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const sample = () => {
    setParty("Tolu's 30th");
    setCelebrant("Tolu Adeyemi");
    setDate("2026-12-12");
    setPct(60);
    setVendors([
      { name: "DJ Kobi", role: "DJ", amount: 150000 },
      { name: "MC Bimbo", role: "MC", amount: 80000 },
    ]);
  };
  const total = vendors.reduce((s, v) => s + v.amount, 0);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    const bad = vendors.find((v) => v.amount < 1000 || v.amount > MAX);
    if (bad) return setErr(`Each vendor amount has to be between ${naira(1000)} and ${naira(MAX)}.`);
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/try", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: party,
          celebrantName: celebrant,
          eventDate: date,
          nairaSharePct: pct,
          vendors: vendors.filter((v) => v.name.trim()).map((v) => ({ name: v.name, role: v.role, amountNgn: v.amount })),
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Something went wrong. Try again.");
      window.location.href = `/try/${body.id}`;
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Page narrow>
      <Eyebrow>TRY IT</Eyebrow>
      <h1 className="mt-2 font-display text-5xl font-[450] leading-[1.1]">Set up your own party</h1>
      <p className="mt-3 text-base font-[360] text-graphite">
        Put in your details and spray any amount up to {naira(MAX)}. The agent works out what to convert and who to pay at today's live rate. It's a practice run, so no money moves.
      </p>

      <button type="button" className={`${btnOutlineSm} mt-5`} onClick={sample}>
        Fill in a sample party
      </button>

      <form onSubmit={start} className="mt-6 space-y-6">
        <div>
          <label htmlFor="party" className="block text-sm font-semibold">Party name</label>
          <input id="party" required maxLength={80} className={inputCls} placeholder="For example, Tolu's 30th" value={party} onChange={(e) => setParty(e.target.value)} />
        </div>
        <div>
          <label htmlFor="celebrant" className="block text-sm font-semibold">Celebrant</label>
          <input id="celebrant" required maxLength={80} className={inputCls} placeholder="For example, Tolu Adeyemi" value={celebrant} onChange={(e) => setCelebrant(e.target.value)} />
        </div>
        <div>
          <label htmlFor="date" className="block text-sm font-semibold">Date</label>
          <input id="date" type="date" required className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="pct" className="block text-sm font-semibold">Share kept as naira: {pct}%</label>
          <input id="pct" type="range" min={0} max={100} step={5} className="mt-2 w-full accent-ink" value={pct} onChange={(e) => setPct(Number(e.target.value))} />
          <p className="mt-1 text-sm text-steel">The agent converts this share of the sprays to naira and keeps the rest in dollars.</p>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Vendors the agent pays</legend>
          <div className="mt-2 space-y-3">
            {vendors.map((v, i) => (
              <div key={i} className="grid grid-cols-[1fr_5.5rem_7.5rem_auto] items-end gap-2">
                <input aria-label={`Vendor ${i + 1} name`} className={inputCls + " mt-0"} placeholder="Name" maxLength={60} value={v.name} onChange={(e) => setV(i, { name: e.target.value })} />
                <input aria-label={`Vendor ${i + 1} role`} className={inputCls + " mt-0"} placeholder="Role" maxLength={40} value={v.role} onChange={(e) => setV(i, { role: e.target.value })} />
                <input aria-label={`Vendor ${i + 1} amount in naira`} inputMode="numeric" className={inputCls + " mt-0"} placeholder="₦" value={group(v.amount)} onChange={(e) => setV(i, { amount: Math.min(parseNaira(e.target.value), MAX) })} />
                <button type="button" aria-label={`Remove vendor ${i + 1}`} className="px-1 py-2 text-steel hover:text-ink" onClick={() => setVendors((vs) => vs.filter((_, j) => j !== i))}>
                  x
                </button>
              </div>
            ))}
          </div>
          {vendors.length < 4 && (
            <button type="button" className={`${btnOutlineSm} mt-3`} onClick={() => setVendors((vs) => [...vs, { name: "", role: "", amount: 50000 }])}>
              Add vendor
            </button>
          )}
          <p className="mt-2 text-sm text-steel">Vendors total {naira(total)}. Each amount can be {naira(1000)} to {naira(MAX)}.</p>
        </fieldset>

        {rate && <p className="text-sm text-steel">Today's rate: {naira(Math.round(Number(rate) / 1e6))} per $1</p>}
        {err && (
          <p className="text-sm font-semibold text-ink" role="alert">
            {err}
          </p>
        )}
        <button className={`${btn} w-full`} disabled={busy}>
          {busy ? "Starting your party" : "Start the party"}
        </button>
        <p className="text-sm text-steel">Next you get a party page where you spray any amount as different guests, then run the agent to see who gets paid.</p>
      </form>
    </Page>
  );
}
