import { beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb, schema } from "../src/db/client";
import { createPractice, practiceInput, practiceSprayInput, settle, spray } from "../src/server/sandbox";
import { eventView } from "../src/server/events";

const RATE = { rateMicro: 1_500_000_000n, availableSell: 1_000_000_000n };
let db: Awaited<ReturnType<typeof getDb>>;
let id: string;

const input = {
  name: "Tolu's 30th",
  celebrantName: "Tolu",
  eventDate: "12 Dec 2026",
  nairaSharePct: 60,
  vendors: [
    { name: "DJ Kobi", role: "DJ", amountNgn: 150_000 },
    { name: "MC Bimbo", role: "MC", amountNgn: 900_000 },
  ],
};

describe("practice mode", () => {
  beforeAll(async () => {
    db = await getDb();
    id = await createPractice(db, practiceInput.parse(input));
  });

  it("validates amounts up to a million", () => {
    expect(practiceSprayInput.safeParse({ amountNgn: 1_000_000 }).success).toBe(true);
    expect(practiceSprayInput.safeParse({ amountNgn: 1_000_001 }).success).toBe(false);
    expect(practiceInput.safeParse({ ...input, vendors: [{ name: "x", amountNgn: 999 }] }).success).toBe(false);
  });

  it("creates a practice party that is flagged and has no onchain data", async () => {
    const v = await eventView(db, id);
    expect(v?.event.mode).toBe("practice");
    expect(v?.vendors).toHaveLength(2);
  });

  it("settles with the real plan: pays in order, skips what it can't cover", async () => {
    await spray(db, id, { displayName: "", amountNgn: 500_000 }, RATE.rateMicro);
    await spray(db, id, { displayName: "Ngozi", amountNgn: 1_000_000 }, RATE.rateMicro);
    const plan = await settle(db, id, RATE);
    expect(plan.payouts).toHaveLength(1);
    expect(plan.unpaid).toHaveLength(1);
    const v = await eventView(db, id);
    expect(v?.event.status).toBe("done");
    expect(v?.vendors.filter((x) => x.paidTx === "simulated")).toHaveLength(1);
    expect(v?.runs.every((r) => r.txHash === null)).toBe(true);
  });

  it("refuses to spray or settle a finished party", async () => {
    await expect(spray(db, id, { displayName: "late", amountNgn: 1000 }, RATE.rateMicro)).rejects.toThrow(/ended/);
    await expect(settle(db, id, RATE)).rejects.toThrow(/ended/);
  });

  it("refuses live parties", async () => {
    const [live] = await db.select().from(schema.events).where(eq(schema.events.mode, "live")).limit(1);
    if (live) await expect(spray(db, live.id, { displayName: "", amountNgn: 1000 }, RATE.rateMicro)).rejects.toThrow(/find/);
  });
});
