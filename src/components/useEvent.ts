"use client";
import { useEffect, useState } from "react";

export type Spray = { id: string; txHash: string; fromWallet: string; amountUsdt: string; amountNgn: number | null; displayName: string; blockTime: string };
export type Vendor = { id: string; name: string; role: string; wallet: string; amountNgn: number; paidTx: string | null };
export type Run = { id: string; kind: string; status: string; detail: string; txHash: string | null; createdAt: string };
export type EventView = {
  event: { id: string; name: string; celebrantName: string; eventDate: string; wallet: string; nairaSharePct: number; status: string };
  vendors: Vendor[];
  sprays: Spray[];
  runs: Run[];
  session: { expiry: number; revoked: boolean } | null;
  totals: { usdt: string; count: number };
};

/** Event data refreshed every few seconds. Simple and robust on flaky party Wi-Fi. */
export function useEvent(id: string, everyMs = 3000) {
  const [data, setData] = useState<EventView | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/events/${id}`, { cache: "no-store" });
        if (res.status === 404) return void setError("Event not found");
        const body = (await res.json()) as EventView;
        if (!stop) setData(body);
      } catch {
        if (!stop) setError("Can't reach the server, retrying");
      }
    };
    load();
    const t = setInterval(load, everyMs);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [id, everyMs]);
  return { data, error };
}

export const usd = (atomic: string | bigint) => (Number(atomic) / 1e6).toFixed(2);
export const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
export const short = (a: string) => `${a.slice(0, 6)}...${a.slice(-4)}`;
