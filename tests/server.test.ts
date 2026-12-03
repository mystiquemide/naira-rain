import { beforeAll, describe, expect, it } from "vitest";
import { getDb, schema } from "../src/db/client";
import { decrypt, encrypt } from "../src/server/crypto";
import { createEvent, eventView, saveSession } from "../src/server/events";
import { ingest } from "../src/server/indexer";

process.env.SESSION_ENC_KEY = "test-key";
const CELEB = "0x00000000000000000000000000000000000000a1";
const H1 = "0x" + "1".repeat(64);
const H2 = "0x" + "2".repeat(64);

describe("crypto", () => {
  it("round-trips and rejects tampering", () => {
    const blob = encrypt("session-json");
    expect(decrypt(blob)).toBe("session-json");
    const raw = Buffer.from(blob, "base64");
    raw[raw.length - 1] ^= 1;
    expect(() => decrypt(raw.toString("base64"))).toThrow();
  });
});

describe("event store and indexer ingest", () => {
  let db: Awaited<ReturnType<typeof getDb>>;
  let id: string;

  beforeAll(async () => {
    db = await getDb();
    id = await createEvent(
      db,
      {
        name: "Tunde & Bisi",
        celebrantName: "Tunde",
        eventDate: "2026-12-05",
        wallet: CELEB,
        nairaSharePct: 60,
        vendors: [{ name: "DJ Tunde", role: "DJ", wallet: "0x00000000000000000000000000000000000000d1", amountNgn: 30000 }],
      },
      100n,
    );
  });

  it("matches a spray to the guest's intent and defaults to Anonymous guest", async () => {
    await db.insert(schema.sprayIntents).values({ txHash: H1, eventId: id, displayName: "Auntie Ngozi", amountNgn: 5000 });
    const logs = [
      { txHash: H1, logIndex: 0, from: "0xaaa", value: 3_472_223n, blockTime: new Date("2026-12-05T18:00:00Z") },
      { txHash: H2, logIndex: 1, from: "0xbbb", value: 1_000_000n, blockTime: new Date("2026-12-05T18:01:00Z") },
    ];
    expect(await ingest(db, id, logs, 1_440_000_000n)).toBe(2);
    // Reading the same logs again adds nothing
    expect(await ingest(db, id, logs, 1_440_000_000n)).toBe(0);

    const view = await eventView(db, id);
    const byTx = Object.fromEntries(view!.sprays.map((s) => [s.txHash, s]));
    expect(byTx[H1].displayName).toBe("Auntie Ngozi");
    expect(byTx[H1].amountNgn).toBe(5000);
    expect(byTx[H2].displayName).toBe("Anonymous guest");
    expect(byTx[H2].amountNgn).toBe(1440);
    expect(view!.totals).toEqual({ usdt: "4472223", count: 2 });
  });

  it("stores the session encrypted and never exposes it", async () => {
    await saveSession(db, id, { session: { expiry: 2_000_000_000, publicKey: "0xabc" } });
    const [row] = await db.select().from(schema.sessions);
    expect(row.encrypted).not.toContain("0xabc");
    expect(JSON.parse(decrypt(row.encrypted)).publicKey).toBe("0xabc");
    const view = await eventView(db, id);
    expect(JSON.stringify(view, (_, v) => (typeof v === "bigint" ? v.toString() : v))).not.toContain(row.encrypted);
    expect(view!.session).toEqual({ expiry: 2_000_000_000, revoked: false });
  });
});
