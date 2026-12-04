"use client";
import { use, useState } from "react";
import { StatusScreen } from "@/components/Status";
import { PracticeBanner } from "@/components/Practice";
import { useEvent, usd } from "@/components/useEvent";
import { Chip, Eyebrow, Page, Stat, btn, btnOutline, row } from "@/components/ui";
import { copy, naira } from "@/lib/copy";

export default function PracticeAgent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function run() {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch(`/api/try/${id}/settle`, { method: "POST" });
      if (!res.ok) setMsg((await res.json()).error ?? "That didn't go through. Try again.");
    } catch {
      setMsg(copy.offline);
    }
    setBusy(false);
  }

  if (error && !data) return <StatusScreen message={error} />;
  if (!data) return <StatusScreen message={copy.loading} loading />;
  const { event, vendors, runs } = data;
  const done = event.status === "done";
  const sprayedNgn = data.sprays.reduce((s, x) => s + (x.amountNgn ?? 0), 0);
  const owed = vendors.reduce((s, v) => s + v.amountNgn, 0);
  const log = [...runs].reverse();

  return (
    <Page>
      <PracticeBanner />
      <Eyebrow>{event.name}</Eyebrow>
      <h1 className="mt-2 font-display text-5xl font-[450] leading-[1.1] sm:text-[71px]">{done ? "What the agent did" : "Ready for the agent"}</h1>
      <p className="mt-3 max-w-2xl text-base font-[360] text-graphite">
        {done
          ? "This is the plan the real agent follows, run at today's rate. In a live party each line below is a transaction on Celo."
          : `The agent converts ${event.nairaSharePct}% of the sprays to naira, then pays vendors in the order you listed them. A vendor is paid in full or not at all.`}
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Sprayed" value={naira(sprayedNgn)} sub={`${data.totals.count} sprays, $${usd(data.totals.usdt)}`} />
        <Stat label="Vendors owed" value={naira(owed)} sub={`${vendors.length} vendors`} />
        <Stat label="Naira share" value={`${event.nairaSharePct}%`} />
      </div>

      <h2 className="mt-12 font-display text-[32px] font-[450] leading-tight">Vendors</h2>
      <div className="mt-2">
        {vendors.length === 0 && <p className="border-t border-rule py-3 text-graphite">No vendors on this party.</p>}
        {vendors.map((v) => (
          <div key={v.id} className={row}>
            <span>
              <span className="font-semibold">{v.name}</span> <span className="text-graphite">{v.role}</span>
            </span>
            <span className="flex items-center gap-3">
              <span>{naira(v.amountNgn)}</span>
              {v.paidTx ? <Chip tone="green">Paid (practice)</Chip> : <Chip>{done ? "Not paid" : "Waiting"}</Chip>}
            </span>
          </div>
        ))}
      </div>

      {!done ? (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button className={btn} disabled={busy} onClick={run}>
            {busy ? "The agent is working" : "Run the agent"}
          </button>
          <a className={btnOutline} href={`/try/${id}`}>
            Back to spraying
          </a>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a className={btn} href="/try">
            Run another party
          </a>
          <a className={btnOutline} href="/agent">
            See the real agent
          </a>
        </div>
      )}
      {msg && (
        <p className="mt-3 text-sm font-semibold" role="alert">
          {msg}
        </p>
      )}

      {log.length > 0 && (
        <>
          <h2 className="mt-12 font-display text-[32px] font-[450] leading-tight">Agent log</h2>
          <div className="mt-2">
            {log.map((r) => (
              <div key={r.id} className={row}>
                <span>
                  {r.detail}
                </span>
                <Chip>{r.status === "ok" ? "Simulated" : "Skipped"}</Chip>
              </div>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}
