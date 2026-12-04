"use client";
import { useCallback, useEffect, useState } from "react";

export const parseNaira = (v: string) => Number(v.replace(/[^\d]/g, "")) || 0;
export const group = (n: number) => (n ? n.toLocaleString("en-NG") : "");

export function PracticeBanner() {
  return (
    <p className="mb-6 rounded-[2px] border border-edge bg-ice px-3 py-2 text-sm text-graphite" role="note">
      Practice party. The rate and the agent's plan are real, but no money moves and nothing goes onchain.
    </p>
  );
}

/** Live USD₮ to naira rate, refreshed on demand. */
export function useRate() {
  const [rate, setRate] = useState<bigint | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    fetch("/api/rate")
      .then((r) => r.json())
      .then((r) => (r.rateMicro ? setRate(BigInt(r.rateMicro)) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);
  return { rate, failed, retry: load };
}

export const inputCls = "mt-1 w-full border border-edge bg-paper px-3 py-2 text-base font-medium placeholder:text-steel";
