// All amounts are bigint in 6-decimal atomic units (USD₮ and cNGN both use 6).
// A rate is "cNGN per 1 USD₮" as a 6-decimal fixed-point bigint.

export const MICRO = 1_000_000n;

/** Parse a decimal rate like "1439.57" into 6-decimal fixed point. */
export function parseRate(rate: string | number): bigint {
  const s = typeof rate === "number" ? rate.toFixed(6) : rate.trim();
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error(`Bad rate: ${rate}`);
  const [whole, frac = ""] = s.split(".");
  const fracPadded = (frac + "000000").slice(0, 6);
  const out = BigInt(whole) * MICRO + BigInt(fracPadded);
  if (out <= 0n) throw new Error("Rate must be positive");
  return out;
}

/** USD₮ (atomic) a guest must send to spray `naira` whole naira. Rounds up. */
export function usdtForNaira(naira: number, rateMicro: bigint): bigint {
  if (!Number.isInteger(naira) || naira <= 0) throw new Error("naira must be a positive integer");
  const cngn = BigInt(naira) * MICRO;
  return ceilDiv(cngn * MICRO, rateMicro);
}

/** Naira value (atomic cNGN) of a USD₮ amount at a rate. Rounds down. */
export function cngnForUsdt(usdt: bigint, rateMicro: bigint): bigint {
  return (usdt * rateMicro) / MICRO;
}

export function ceilDiv(a: bigint, b: bigint): bigint {
  return (a + b - 1n) / b;
}

/** "12.345600" style display from atomic units, trimmed to `dp` places. */
export function fmt(atomic: bigint, dp = 2): string {
  const neg = atomic < 0n;
  const v = neg ? -atomic : atomic;
  const whole = v / MICRO;
  const frac = (v % MICRO).toString().padStart(6, "0").slice(0, dp);
  const w = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${neg ? "-" : ""}${w}${dp > 0 ? "." + frac : ""}`;
}

/** Parse a user-typed decimal string into atomic units, or null if invalid. */
export function parseAmount(s: string): bigint | null {
  if (!/^\d+(\.\d{1,6})?$/.test(s.trim())) return null;
  const [w, f = ""] = s.trim().split(".");
  return BigInt(w) * MICRO + BigInt((f + "000000").slice(0, 6));
}
