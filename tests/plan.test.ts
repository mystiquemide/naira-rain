import { describe, expect, it } from "vitest";
import { buildPlan, checkPolicy, type Vendor } from "../src/lib/plan";
import { cngnForUsdt, fmt, parseAmount, parseRate, usdtForNaira } from "../src/lib/money";

const DJ: Vendor = { id: "dj", name: "DJ Tunde", wallet: "0x00000000000000000000000000000000000000d1", amountNgn: 30_000 };
const MC: Vendor = { id: "mc", name: "MC Bola", wallet: "0x00000000000000000000000000000000000000c2", amountNgn: 20_000 };
const rate = parseRate("1440");

describe("money", () => {
  it("parses rates into 6-decimal fixed point", () => {
    expect(parseRate("1439.57")).toBe(1_439_570_000n);
    expect(parseRate(1440)).toBe(1_440_000_000n);
    expect(() => parseRate("abc")).toThrow();
    expect(() => parseRate("0")).toThrow();
  });

  it("prices a spray in USD₮, rounding up so the celebrant is never short", () => {
    // N1,000 at 1440 = 0.694444... USD₮ -> rounds up to 0.694445
    expect(usdtForNaira(1000, rate)).toBe(694_445n);
    // N500 at 1440 -> 0.347222.. -> 0.347223
    expect(usdtForNaira(500, rate)).toBe(347_223n);
  });

  it("converts USD₮ to cNGN rounding down", () => {
    expect(cngnForUsdt(1_000_000n, rate)).toBe(1_440_000_000n);
  });

  it("formats and parses amounts", () => {
    expect(fmt(1_234_567_890n, 2)).toBe("1,234.56");
    expect(parseAmount("12.5")).toBe(12_500_000n);
    expect(parseAmount("1.1234567")).toBeNull();
    expect(parseAmount("-1")).toBeNull();
  });
});

describe("buildPlan", () => {
  it("converts the chosen share and pays vendors in full", () => {
    // 100 USD₮, 60% to naira = 60 USD₮ -> ~86,382 cNGN after fee
    const plan = buildPlan({
      usdtBalance: 100_000_000n,
      nairaSharePct: 60,
      vendors: [DJ, MC],
      rateMicro: rate,
    });
    expect(plan.convertUsdt).toBe(60_000_000n);
    expect(plan.keepUsdt).toBe(40_000_000n);
    expect(plan.payouts.map((p) => p.amountCngn)).toEqual([30_000_000_000n, 20_000_000_000n]);
    expect(plan.unpaid).toEqual([]);
    expect(plan.leftoverCngn).toBeGreaterThan(0n);
  });

  it("does not convert below Textile's $1 minimum", () => {
    const plan = buildPlan({ usdtBalance: 1_500_000n, nairaSharePct: 50, vendors: [DJ], rateMicro: rate });
    expect(plan.convertUsdt).toBe(0n);
    expect(plan.keepUsdt).toBe(1_500_000n);
    expect(plan.reason).toMatch(/minimum/);
    expect(plan.unpaid).toHaveLength(1);
  });

  it("pays vendors in order and reports the one it cannot fully pay", () => {
    // 20 USD₮ all converted -> ~28,794 cNGN: DJ (30k) does not fit, MC (20k) does
    const plan = buildPlan({
      usdtBalance: 20_000_000n,
      nairaSharePct: 100,
      vendors: [DJ, MC],
      rateMicro: rate,
    });
    expect(plan.payouts.map((p) => p.vendorId)).toEqual(["mc"]);
    expect(plan.unpaid).toEqual([{ vendorId: "dj", shortfallNgn: expect.any(Number) }]);
    expect(plan.unpaid[0].shortfallNgn).toBeGreaterThan(0);
  });

  it("never plans to pay out more than the conversion yields", () => {
    const plan = buildPlan({ usdtBalance: 50_000_000n, nairaSharePct: 100, vendors: [DJ, MC], rateMicro: rate });
    const paid = plan.payouts.reduce((s, p) => s + p.amountCngn, 0n);
    expect(paid + plan.leftoverCngn).toBe(plan.expectedCngn);
  });

  it("caps the conversion to Textile's available depth", () => {
    // 100 USD₮ wanted at 100%, but only 3.012798 USD₮ can be quoted right now
    const plan = buildPlan({
      usdtBalance: 100_000_000n,
      nairaSharePct: 100,
      vendors: [DJ, MC],
      rateMicro: rate,
      maxConvertUsdt: 3_012_798n,
    });
    expect(plan.cappedByLiquidity).toBe(true);
    expect(plan.convertUsdt).toBe(3_012_798n);
    expect(plan.keepUsdt).toBe(100_000_000n - 3_012_798n);
    // ~4,338 cNGN cannot cover a 30,000 naira vendor, so it is reported unpaid
    expect(plan.payouts).toEqual([]);
    expect(plan.unpaid.map((u) => u.vendorId)).toEqual(["dj", "mc"]);
  });

  it("converts nothing when the available depth is below the $1 minimum", () => {
    const plan = buildPlan({
      usdtBalance: 10_000_000n,
      nairaSharePct: 100,
      vendors: [DJ],
      rateMicro: rate,
      maxConvertUsdt: 500_000n,
    });
    expect(plan.convertUsdt).toBe(0n);
    expect(plan.reason).toMatch(/minimum/);
  });

  it("rejects bad input", () => {
    expect(() => buildPlan({ usdtBalance: 1n, nairaSharePct: 101, vendors: [], rateMicro: rate })).toThrow();
    expect(() =>
      buildPlan({ usdtBalance: 10_000_000n, nairaSharePct: 100, vendors: [{ ...DJ, amountNgn: 0 }], rateMicro: rate }),
    ).toThrow();
  });
});

describe("checkPolicy", () => {
  const USDT = "0x48065fbbe25f71c9282ddf5e1cd6d6a887483d5e";
  const REACTOR = "0xa9aa0a64769cbed4d3b1ceb4df01cde915c235b3";
  const policy = {
    allowedTargets: new Set([USDT, REACTOR]),
    allowedRecipients: new Set([DJ.wallet.toLowerCase()]),
    remaining: new Map([[USDT, 50_000_000n]]),
    expiry: 2_000_000_000,
  };
  const now = 1_900_000_000;

  it("allows calls inside the limits", () => {
    const r = checkPolicy(
      [{ to: USDT as `0x${string}`, spendToken: USDT as `0x${string}`, spendAmount: 40_000_000n }],
      policy,
      now,
    );
    expect(r.ok).toBe(true);
  });

  it("blocks a contract that is not allowlisted", () => {
    const r = checkPolicy([{ to: "0x0000000000000000000000000000000000000bad" }], policy, now);
    expect(r).toEqual({ ok: false, reason: expect.stringMatching(/allowlist/) });
  });

  it("blocks a payee that is not approved", () => {
    const r = checkPolicy(
      [{ to: USDT as `0x${string}`, recipient: "0x0000000000000000000000000000000000000bad" }],
      policy,
      now,
    );
    expect(r).toEqual({ ok: false, reason: expect.stringMatching(/approved payee/) });
  });

  it("blocks spend over the remaining cap, summed across calls", () => {
    const call = { to: USDT as `0x${string}`, spendToken: USDT as `0x${string}`, spendAmount: 30_000_000n };
    expect(checkPolicy([call, call], policy, now)).toEqual({ ok: false, reason: expect.stringMatching(/cap/) });
  });

  it("blocks everything after expiry", () => {
    const r = checkPolicy([{ to: USDT as `0x${string}` }], policy, 2_000_000_001);
    expect(r).toEqual({ ok: false, reason: expect.stringMatching(/expired/) });
  });
});
