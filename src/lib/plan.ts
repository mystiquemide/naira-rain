import type { Address } from "viem";
import { TEXTILE } from "./chain";
import { MICRO, cngnForUsdt } from "./money";

export type Vendor = {
  id: string;
  name: string;
  wallet: Address;
  /** Amount owed in whole naira */
  amountNgn: number;
};

export type PlanInput = {
  /** USD₮ currently in the celebrant wallet, atomic */
  usdtBalance: bigint;
  /** Share of the balance to convert to naira, 0 to 100 */
  nairaSharePct: number;
  vendors: Vendor[];
  /** cNGN per 1 USD₮, 6-decimal fixed point */
  rateMicro: bigint;
  /**
   * Most USD₮ Textile will currently quote (its `availableSellAmount`).
   * The USD₮ to cNGN side is thin, so the conversion is capped to this.
   */
  maxConvertUsdt?: bigint;
};

export type Payout = { vendorId: string; wallet: Address; amountCngn: bigint };
export type Unpaid = { vendorId: string; shortfallNgn: number };

export type Plan = {
  /** USD₮ to sell on Textile (0n when nothing should be converted) */
  convertUsdt: bigint;
  /** USD₮ left untouched as the dollar savings */
  keepUsdt: bigint;
  /** cNGN expected from the conversion, after the taker fee */
  expectedCngn: bigint;
  payouts: Payout[];
  unpaid: Unpaid[];
  /** cNGN left in the wallet after all payouts (the celebrant's naira) */
  leftoverCngn: bigint;
  /** True when the conversion was cut down to fit Textile's available depth */
  cappedByLiquidity: boolean;
  /** Why nothing was converted, when convertUsdt is 0n */
  reason?: string;
};

export function buildPlan(input: PlanInput): Plan {
  const { usdtBalance, nairaSharePct, vendors, rateMicro } = input;
  if (nairaSharePct < 0 || nairaSharePct > 100 || !Number.isFinite(nairaSharePct)) {
    throw new Error("nairaSharePct must be between 0 and 100");
  }
  if (usdtBalance < 0n) throw new Error("negative balance");

  const empty = (reason: string): Plan => ({
    convertUsdt: 0n,
    keepUsdt: usdtBalance,
    expectedCngn: 0n,
    payouts: [],
    unpaid: vendors.map((v) => ({ vendorId: v.id, shortfallNgn: v.amountNgn })),
    leftoverCngn: 0n,
    cappedByLiquidity: false,
    reason,
  });

  // Whole-percent shares only, so the maths stays exact
  const pct = BigInt(Math.round(nairaSharePct));
  const wanted = (usdtBalance * pct) / 100n;
  const cap = input.maxConvertUsdt;
  const cappedByLiquidity = cap !== undefined && wanted > cap;
  const convertUsdt = cappedByLiquidity ? cap : wanted;

  if (convertUsdt < TEXTILE.minSell) {
    return empty(`Below the exchange's $1 minimum, so nothing was converted`);
  }

  // Conservative: assume the 2 bps taker fee comes out of what we receive
  const afterFee = (convertUsdt * (10_000n - TEXTILE.takerFeeBps)) / 10_000n;
  const expectedCngn = cngnForUsdt(afterFee, rateMicro);

  let remaining = expectedCngn;
  const payouts: Payout[] = [];
  const unpaid: Unpaid[] = [];

  for (const v of vendors) {
    if (!Number.isInteger(v.amountNgn) || v.amountNgn <= 0) {
      throw new Error(`Vendor ${v.name} has an invalid amount`);
    }
    const owed = BigInt(v.amountNgn) * MICRO;
    if (owed <= remaining) {
      payouts.push({ vendorId: v.id, wallet: v.wallet, amountCngn: owed });
      remaining -= owed;
    } else {
      // No partial payments: a vendor is paid in full or reported as unpaid
      unpaid.push({ vendorId: v.id, shortfallNgn: Number((owed - remaining) / MICRO) });
    }
  }

  return {
    convertUsdt,
    keepUsdt: usdtBalance - convertUsdt,
    expectedCngn,
    payouts,
    unpaid,
    leftoverCngn: remaining,
    cappedByLiquidity,
  };
}

// ---------- Policy check (mirrors the onchain session limits) ----------

export type Policy = {
  /** Contract addresses the session may call (lowercased) */
  allowedTargets: ReadonlySet<string>;
  /** Vendor and celebrant addresses the agent may pay (our own offchain rule) */
  allowedRecipients: ReadonlySet<string>;
  /** Remaining spend per token address (lowercased) for the current period */
  remaining: ReadonlyMap<string, bigint>;
  /** Unix seconds */
  expiry: number;
};

export type PlannedCall = {
  to: Address;
  /** Token moved by this call, if it spends one */
  spendToken?: Address;
  spendAmount?: bigint;
  /** Recipient of a transfer, if any */
  recipient?: Address;
};

export type PolicyResult = { ok: true } | { ok: false; reason: string };

export function checkPolicy(calls: PlannedCall[], policy: Policy, nowSec: number): PolicyResult {
  if (nowSec >= policy.expiry) return { ok: false, reason: "Session has expired" };

  const spent = new Map<string, bigint>();
  for (const c of calls) {
    if (!policy.allowedTargets.has(c.to.toLowerCase())) {
      return { ok: false, reason: `Contract ${c.to} is not on the allowlist` };
    }
    if (c.recipient && !policy.allowedRecipients.has(c.recipient.toLowerCase())) {
      return { ok: false, reason: `Recipient ${c.recipient} is not an approved payee` };
    }
    if (c.spendToken && c.spendAmount !== undefined) {
      const key = c.spendToken.toLowerCase();
      spent.set(key, (spent.get(key) ?? 0n) + c.spendAmount);
    }
  }
  for (const [token, total] of spent) {
    const left = policy.remaining.get(token) ?? 0n;
    if (total > left) return { ok: false, reason: `Spend cap exceeded for token ${token}` };
  }
  return { ok: true };
}
