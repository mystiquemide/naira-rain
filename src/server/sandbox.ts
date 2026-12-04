import { randomUUID } from "node:crypto";
import { and, count, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/client";
import { schema } from "../db/client";
import { naira, usdFrom } from "../lib/copy";
import { usdtForNaira } from "../lib/money";
import { buildPlan } from "../lib/plan";
import type { RateQuote } from "./rate";

/** Practice parties run the real plan at the live rate but never touch the chain. */
export const LIMITS = {
  maxNaira: 1_000_000,
  minVendorNaira: 1_000,
  maxVendors: 4,
  maxSprays: 200,
  ttlHours: 24,
  perHour: 300,
} as const;

export const practiceInput = z.object({
  name: z.string().trim().min(1).max(80),
  celebrantName: z.string().trim().min(1).max(80),
  eventDate: z.string().trim().min(1).max(40),
  nairaSharePct: z.number().int().min(0).max(100),
  vendors: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        role: z.string().trim().max(40).default(""),
        amountNgn: z.number().int().min(LIMITS.minVendorNaira).max(LIMITS.maxNaira),
      }),
    )
    .max(LIMITS.maxVendors),
});

export const practiceSprayInput = z.object({
  displayName: z.string().trim().max(40).default(""),
  amountNgn: z.number().int().min(100).max(LIMITS.maxNaira),
});

export class PracticeError extends Error {
  constructor(
    message: string,
    readonly code: "not_found" | "ended" | "full" | "busy",
  ) {
    super(message);
  }
}

export async function createPractice(db: Db, input: z.infer<typeof practiceInput>) {
  const since = new Date(Date.now() - 3_600_000);
  const [recent] = await db
    .select({ n: count() })
    .from(schema.events)
    .where(and(eq(schema.events.mode, "practice"), gt(schema.events.createdAt, since)));
  if ((recent?.n ?? 0) >= LIMITS.perHour) throw new PracticeError("Lots of people are trying the app right now. Try again in a few minutes.", "busy");

  const id = `p${randomUUID().replace(/-/g, "").slice(0, 7)}`;
  await db.insert(schema.events).values({
    id,
    name: input.name,
    celebrantName: input.celebrantName,
    eventDate: input.eventDate,
    wallet: "practice",
    nairaSharePct: input.nairaSharePct,
    status: "live",
    mode: "practice",
  });
  if (input.vendors.length) {
    await db.insert(schema.vendors).values(
      input.vendors.map((v) => ({
        id: randomUUID().slice(0, 8),
        eventId: id,
        name: v.name,
        role: v.role,
        wallet: "practice",
        amountNgn: v.amountNgn,
      })),
    );
  }
  return id;
}

async function openParty(db: Db, id: string) {
  const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, id));
  if (!ev || ev.mode !== "practice") throw new PracticeError("We can't find this practice party.", "not_found");
  const aged = Date.now() - ev.createdAt.getTime() > LIMITS.ttlHours * 3_600_000;
  if (aged || ev.status === "done") throw new PracticeError("This practice party has ended. Start a new one.", "ended");
  return ev;
}

export async function spray(db: Db, id: string, input: z.infer<typeof practiceSprayInput>, rateMicro: bigint) {
  await openParty(db, id);
  const [n] = await db.select({ n: count() }).from(schema.sprays).where(eq(schema.sprays.eventId, id));
  if ((n?.n ?? 0) >= LIMITS.maxSprays) throw new PracticeError("This practice party is full. Start a new one.", "full");
  await db.insert(schema.sprays).values({
    id: randomUUID(),
    eventId: id,
    txHash: `practice-${randomUUID()}`,
    logIndex: 0,
    fromWallet: "practice",
    amountUsdt: usdtForNaira(input.amountNgn, rateMicro),
    amountNgn: input.amountNgn,
    displayName: input.displayName || "Anonymous guest",
    blockTime: new Date(),
  });
}

/** Runs the agent's real plan against the sprays so far and records what it would have done. */
export async function settle(db: Db, id: string, rate: Pick<RateQuote, "rateMicro" | "availableSell">) {
  const ev = await openParty(db, id);
  const vendors = await db.select().from(schema.vendors).where(eq(schema.vendors.eventId, id));
  const [total] = await db
    .select({ usdt: sql<string>`coalesce(sum(${schema.sprays.amountUsdt}), 0)::text` })
    .from(schema.sprays)
    .where(eq(schema.sprays.eventId, id));
  const balance = BigInt(total?.usdt ?? "0");

  const plan = buildPlan({
    usdtBalance: balance,
    nairaSharePct: ev.nairaSharePct,
    vendors: vendors.map((v) => ({ id: v.id, name: v.name, wallet: "0x0000000000000000000000000000000000000000" as const, amountNgn: v.amountNgn })),
    rateMicro: rate.rateMicro,
    maxConvertUsdt: rate.availableSell,
  });

  const runs: (typeof schema.agentRuns.$inferInsert)[] = [];
  // Spaced a millisecond apart so the log reads in the order things happened
  const t0 = Date.now();
  const add = (kind: string, status: string, detail: string) =>
    runs.push({ id: randomUUID(), eventId: id, kind, status, detail, createdAt: new Date(t0 + runs.length) });

  if (plan.convertUsdt > 0n) {
    const cap = plan.cappedByLiquidity ? ", cut down to what the exchange can fill right now" : "";
    add("convert", "ok", `Converted ${usdFrom(plan.convertUsdt)} to ${naira(Number(plan.expectedCngn / 1_000_000n))} at ${naira(Math.round(Number(rate.rateMicro) / 1e6))} per $1${cap}`);
  } else {
    add("convert", "skipped", plan.reason ?? "Nothing to convert");
  }
  const byId = new Map(vendors.map((v) => [v.id, v]));
  for (const p of plan.payouts) add("payout", "ok", `Paid ${byId.get(p.vendorId)!.name} ${naira(byId.get(p.vendorId)!.amountNgn)}`);
  for (const u of plan.unpaid) add("payout", "skipped", `${byId.get(u.vendorId)!.name} is short by ${naira(u.shortfallNgn)}, so the agent didn't pay them`);

  if (runs.length) await db.insert(schema.agentRuns).values(runs);
  for (const p of plan.payouts) await db.update(schema.vendors).set({ paidTx: "simulated" }).where(eq(schema.vendors.id, p.vendorId));
  await db.update(schema.events).set({ status: "done" }).where(eq(schema.events.id, id));
  return plan;
}
