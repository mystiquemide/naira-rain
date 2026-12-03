"use client";
import { StatusScreen } from "@/components/Status";
import { copy, tidy, when } from "@/lib/copy";
import { use, useEffect, useState } from "react";
import { Qr } from "@/components/Qr";
import { useRoutes } from "@/components/useRoutes";
import { Chip, Eyebrow, Page, Stat, btn, row } from "@/components/ui";
import { naira, short, useEvent, usd } from "@/components/useEvent";
import { addressUrl, txUrl } from "@/lib/chain";

export default function Dashboard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useEvent(id, 3000);
  const routes = useRoutes(id);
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

  const link = `${origin}${routes.spray}`;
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
        : `Active until ${when(data.session.expiry * 1000)}`;

  return (
    <Page>
      <Eyebrow>CELEBRANT DASHBOARD</Eyebrow>
      <h1 className="mt-2 font-display text-5xl font-[450] leading-tight">{data.event.name}</h1>
      <p className="mt-2 text-graphite">
        {data.event.celebrantName} · {data.event.eventDate} · <Chip>{data.event.status}</Chip>
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Sprayed" value={`$${usd(data.totals.usdt)}`} sub={`${data.totals.count} ${data.totals.count === 1 ? "spray" : "sprays"}`} />
        <Stat label={`To naira (${data.event.nairaSharePct}%)`} value={`$${toNaira.toFixed(2)}`} sub="converted by the agent" />
        <Stat label="Kept in dollars" value={`$${(sprayedUsd - toNaira).toFixed(2)}`} sub="stays in your wallet" />
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-3">
        <section className="space-y-8 md:col-span-2">
          <div>
            <Eyebrow>
              VENDORS · {naira(paid)} OF {naira(owed)} PAID
            </Eyebrow>
            <ul className="mt-3">
              {data.vendors.map((v) => (
                <li key={v.id} className={row}>
                  <span>
                    <span className="font-medium">{v.name}</span>{" "}
                    <span className="text-sm text-steel">
                      {v.role} · <span className="font-mono">{short(v.wallet)}</span>
                    </span>
                  </span>
                  <span className="text-right">
                    {naira(v.amountNgn)}{" "}
                    {v.paidTx?.startsWith("0x") ? (
                      <a className="ml-2 text-sm font-semibold text-net underline" href={txUrl(v.paidTx)} target="_blank" rel="noreferrer">
                        ✓ paid
                      </a>
                    ) : (
                      <span className="ml-2 text-sm text-steel">{v.paidTx ? "paid" : "waiting"}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 rounded-lg bg-ice p-6">
              <label htmlFor="token" className="block text-sm font-semibold">
                {copy.tokenLabel}
              </label>
              <div className="mt-1 flex flex-wrap gap-3">
                <input
                  id="token"
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="min-w-0 flex-1 border border-edge bg-paper px-3 py-2 text-base font-medium"
                />
                <button disabled={busy || !token} onClick={settle} className={btn}>
                  {copy.settleButton}
                </button>
              </div>
              <p className="mt-2 text-sm text-steel">{copy.tokenHelp}</p>
              <p className="mt-2 min-h-6 text-sm font-medium text-brown" role="status" aria-live="polite">
                {note}
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-plum p-6 text-paper">
            <Eyebrow light>AGENT</Eyebrow>
            <p className="mt-2 font-display text-[21px] leading-snug">{sessionState}</p>
            <p className="mt-2 text-sm text-paper/80">
              It can only call USD₮, cNGN and the exchange, within daily spend caps. You can revoke it in one transaction from your Altana wallet.
            </p>
            <p className="mt-3 text-sm">
              Your wallet:{" "}
              <a className="font-mono underline" href={addressUrl(data.event.wallet)} target="_blank" rel="noreferrer">
                {short(data.event.wallet)}
              </a>{" "}
              ·{" "}
              <a className="underline" href={routes.proof}>
                Full agent log
              </a>
            </p>
            <ul className="mt-4 space-y-1 border-t border-paper/20 pt-3 text-sm">
              {data.runs.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <span className={r.status === "ok" ? "text-mint" : "text-paper"}>
                    {r.kind.replace("_", " ")} {r.status}
                  </span>{" "}
                  <span className="text-paper/70">{tidy(r.detail).slice(0, 90)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <aside className="self-start rounded-lg border border-rule p-6 text-center">
          <Eyebrow>GUESTS SCAN TO SPRAY</Eyebrow>
          {origin && (
            <div className="mt-4 flex justify-center">
              <Qr value={link} />
            </div>
          )}
          <p className="mt-3 break-all font-mono text-xs text-steel">{link}</p>
          <p className="mt-3 text-sm">
            <a className="font-semibold underline" href={routes.board}>
              Open the live board
            </a>
          </p>
        </aside>
      </div>
    </Page>
  );
}
