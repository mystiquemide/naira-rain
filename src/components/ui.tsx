import type { ReactNode } from "react";

/** Short mono label that sits above a heading. */
export function Eyebrow({ children, light }: { children: ReactNode; light?: boolean }) {
  return <p className={`font-mono text-sm font-medium leading-tight ${light ? "text-mint" : "text-brown"}`}>{children}</p>;
}

export const btn =
  "inline-flex items-center justify-center rounded-[2px] border border-ink bg-ink px-4 py-2 text-base font-semibold text-paper hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-50";
export const btnSm =
  "inline-flex items-center justify-center rounded-[2px] border border-ink bg-ink px-3 py-1.5 text-sm font-semibold text-paper hover:bg-graphite disabled:cursor-not-allowed disabled:opacity-50";
export const btnOutlineSm =
  "inline-flex items-center justify-center rounded border border-ink bg-paper px-2 py-1 text-sm font-semibold text-ink hover:bg-ice";
export const btnOutline =
  "inline-flex items-center justify-center rounded-[2px] border border-ink bg-paper px-4 py-2 text-base font-semibold text-ink hover:bg-ice";

export function Page({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return <main className={`mx-auto w-full px-5 py-10 sm:py-14 ${narrow ? "max-w-md" : "max-w-[1200px]"}`}>{children}</main>;
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-edge bg-paper p-6">
      <p className="text-sm text-steel">{label}</p>
      <p className="mt-1 font-display text-4xl font-[450] leading-tight text-ink">{value}</p>
      {sub && <p className="mt-1 text-sm text-steel">{sub}</p>}
    </div>
  );
}

/** Hairline-ruled row used for lists of sprays, vendors and log lines. */
export const row = "flex items-center justify-between gap-3 border-t border-rule py-3";

export function Chip({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "green" }) {
  return (
    <span
      className={`inline-block rounded-[2px] border px-2 py-0.5 font-mono text-xs font-medium ${
        tone === "green" ? "border-net text-net" : "border-edge text-graphite"
      }`}
    >
      {children}
    </span>
  );
}
