"use client";
import { StatusScreen } from "@/components/Status";
import { copy } from "@/lib/copy";
import { use, useEffect, useState } from "react";
import { Qr } from "@/components/Qr";
import { naira, short, useEvent, usd } from "@/components/useEvent";
import { addressUrl, txUrl } from "@/lib/chain";

export default function Dashboard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id, 3000);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    setToken(sessionStorage.getItem("nr_admin") ?? "");
  }, []);

  async function settle() {
    setBusy(true);
    setNote("");
    sessionStorage.setItem("nr_admin", token);
    const res = await fetch(`/api/events/${id}/settle`, { method: "POST", headers: { authorization: `Bearer ${token}` } });
    setNote(
      res.ok
        ? copy.settleStarted
        : res.status === 401
          ? copy.tokenBad
          : copy.settleFailed,
    );
    setBusy(false);
  }

  if (!data) return error ? <StatusScreen message={error} /> : <StatusScreen message={copy.loading} loading />;

  const link = `${origin}/e/${id}`;
  const sprayedUsd = Number(data.totals.usdt) / 1e6;
  const toNaira = (sprayedUsd * data.event.nairaSharePct) / 100;
  const owed = data.vendors.reduce((s, v) => s + v.amountNgn, 0);
  const paid = data.vendors.filter((v) => v.paidTx).reduce((s, v) => s + v.amountNgn, 0);
  const expired = data.session && data.session.expiry * 1000 < Date.now();
  const sessionState = !data.session
    ? copy.sessionMissing
    : data.session.revoked
      ? copy.sessionRevoked
      : expired
        ? "Expired"
        : `Active until ${new Date(data.session.expiry * 1000).toUTCString()}`;

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <p className="text-sm uppercase tracking-widest text-emerald-200/80">Celebrant dashboard</p>
      <h1 className="text-4xl font-bold">{data.event.name}</h1>
      <p className="mt-1 text-white/70">
        {data.event.celebrantName} · {data.event.eventDate} · {data.event.status}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Sprayed" value={`$${usd(data.totals.usdt)}`} sub={`${data.totals.count} sprays`} />
        <Stat label={`To naira (${data.event.nairaSharePct}%)`} value={`$${toNaira.toFixed(2)}`} sub="converted by the agent" />
        <Stat label="Kept in dollars" value={`$${(sprayedUsd - toNaira).toFixed(2)}`} sub="stays in your wallet" />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <section className="space-y-6 md:col-span-2">
          <div className="rounded-2xl bg-white/10 p-5">
            <h2 className="text-xl font-semibold">
              Vendors, {naira(paid)} of {naira(owed)} paid
            </h2>
            <ul className="mt-3 space-y-2">
              {data.vendors.map((v) => (
                <li key={v.id} className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-3">
                  <span>
                    {v.name} <span className="text-sm text-white/70">{v.role} · {short(v.wallet)}</span>
                  </span>
                  <span className="text-right">
                    {naira(v.amountNgn)}{" "}
                    {v.paidTx?.startsWith("0x") ? (
                      <a className="ml-2 text-emerald-300 underline" href={txUrl(v.paidTx)} target="_blank" rel="noreferrer">
                        paid
                      </a>
                    ) : (
                      <span className="ml-2 text-white/70">{v.paidTx ? "paid" : "waiting"}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div>
                <label htmlFor="token" className="block text-sm text-white/80">{copy.tokenLabel}</label>
                <input
                  id="token"
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="mt-1 rounded-xl bg-white/10 px-4 py-3"
                />
                <p className="mt-1 text-sm text-white/70">{copy.tokenHelp}</p>
              </div>
              <button
                disabled={busy || !token}
                onClick={settle}
                className="rounded-xl bg-emerald-400 px-5 py-3 font-semibold text-emerald-950 disabled:opacity-50"
              >
                {copy.settleButton}
              </button>
            </div>
            <p className="mt-2 min-h-6 text-amber-200" role="status" aria-live="polite">{note}</p>
          </div>

          <div className="rounded-2xl bg-white/10 p-5">
            <h2 className="text-xl font-semibold">Agent</h2>
            <p className="mt-1 text-white/70">Session: {sessionState}</p>
            <p className="text-white/70">
              It can only call USD₮, cNGN and the Textile reactor, within daily spend caps. You can revoke it in one
              transaction from your Altana wallet.
            </p>
            <p className="mt-2 text-sm">
              Your wallet:{" "}
              <a className="underline" href={addressUrl(data.event.wallet)} target="_blank" rel="noreferrer">
                {short(data.event.wallet)}
              </a>{" "}
              · <a className="underline" href={`/e/${id}/proof`}>Full agent log</a>
            </p>
            <ul className="mt-3 space-y-1 text-sm">
              {data.runs.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <span className={r.status === "ok" ? "text-emerald-300" : "text-amber-200"}>
                    {r.kind} {r.status}
                  </span>{" "}
                  <span className="text-white/70">{r.detail.slice(0, 90)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <aside className="rounded-2xl bg-white/10 p-5 text-center">
          <h2 className="text-xl font-semibold">Guests scan to spray</h2>
          {origin && (
            <div className="mt-4 flex justify-center">
              <Qr value={link} />
            </div>
          )}
          <p className="mt-3 break-all text-sm text-white/70">{link}</p>
          <p className="mt-3 text-sm">
            <a className="underline" href={`/e/${id}/board`}>Open the live board</a>
          </p>
        </aside>
      </div>
    </main>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-white/10 p-5">
      <p className="text-sm text-white/70">{label}</p>
      <p className="mt-1 text-3xl font-bold text-emerald-300">{value}</p>
      <p className="text-sm text-white/70">{sub}</p>
    </div>
  );
}
