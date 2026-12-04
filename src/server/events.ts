import { randomUUID } from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { isAddress } from "viem";
import { z } from "zod";
import type { Db } from "../db/client";
import { schema } from "../db/client";
import { encrypt } from "./crypto";

export const createEventInput = z.object({
  name: z.string().min(1).max(80),
  celebrantName: z.string().min(1).max(80),
  eventDate: z.string().min(1).max(40),
  wallet: z.string().refine(isAddress, "wallet must be a Celo address"),
  nairaSharePct: z.number().int().min(0).max(100).default(60),
  vendors: z
    .array(
      z.object({
        name: z.string().min(1).max(60),
        role: z.string().max(40).default(""),
        wallet: z.string().refine(isAddress, "vendor wallet must be a Celo address"),
        amountNgn: z.number().int().positive().max(10_000_000),
      }),
    )
    .max(12),
});

export const intentInput = z.object({
  txHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
  displayName: z.string().trim().min(1).max(40),
  amountNgn: z.number().int().positive().max(10_000_000).optional(),
});

export const sessionInput = z.object({
  /** serializeSession() output */
  session: z.object({ expiry: z.number().int() }).passthrough(),
  /** Optional Textile takerProof signed by the celebrant wallet's admin key */
  takerProof: z.record(z.string(), z.unknown()).optional(),
});

export async function createEvent(db: Db, input: z.infer<typeof createEventInput>, headBlock: bigint) {
  const id = randomUUID().slice(0, 8);
  await db.insert(schema.events).values({
    id,
    name: input.name,
    celebrantName: input.celebrantName,
    eventDate: input.eventDate,
    wallet: input.wallet.toLowerCase(),
    nairaSharePct: input.nairaSharePct,
    startBlock: headBlock,
    status: "live",
  });
  if (input.vendors.length) {
    await db.insert(schema.vendors).values(
      input.vendors.map((v) => ({
        id: randomUUID().slice(0, 8),
        eventId: id,
        name: v.name,
        role: v.role,
        wallet: v.wallet.toLowerCase(),
        amountNgn: v.amountNgn,
      })),
    );
  }
  return id;
}

export async function saveSession(db: Db, eventId: string, input: z.infer<typeof sessionInput>) {
  const encrypted = encrypt(JSON.stringify(input.session));
  const encryptedProof = input.takerProof ? encrypt(JSON.stringify(input.takerProof)) : null;
  await db
    .insert(schema.sessions)
    .values({ eventId, encrypted, expiry: input.session.expiry, encryptedProof })
    .onConflictDoUpdate({
      target: schema.sessions.eventId,
      set: { encrypted, expiry: input.session.expiry, encryptedProof, revokedAt: null },
    });
}

/** Everything the public pages show. Never includes session material. */
export async function eventView(db: Db, id: string) {
  const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, id));
  if (!ev) return null;
  const [vendors, sprays, runs, session, total] = await Promise.all([
    db.select().from(schema.vendors).where(eq(schema.vendors.eventId, id)),
    db.select().from(schema.sprays).where(eq(schema.sprays.eventId, id)).orderBy(desc(schema.sprays.blockTime)).limit(200),
    db.select().from(schema.agentRuns).where(eq(schema.agentRuns.eventId, id)).orderBy(desc(schema.agentRuns.createdAt)).limit(100),
    db.select({ expiry: schema.sessions.expiry, revokedAt: schema.sessions.revokedAt }).from(schema.sessions).where(eq(schema.sessions.eventId, id)),
    db
      .select({ usdt: sql<string>`coalesce(sum(${schema.sprays.amountUsdt}), 0)::text`, count: sql<number>`count(*)::int` })
      .from(schema.sprays)
      .where(eq(schema.sprays.eventId, id)),
  ]);
  return {
    event: {
      id: ev.id,
      name: ev.name,
      celebrantName: ev.celebrantName,
      eventDate: ev.eventDate,
      wallet: ev.wallet,
      nairaSharePct: ev.nairaSharePct,
      status: ev.status,
      mode: ev.mode,
    },
    vendors,
    sprays,
    runs,
    session: session[0] ? { expiry: session[0].expiry, revoked: !!session[0].revokedAt } : null,
    totals: { usdt: total[0]?.usdt ?? "0", count: total[0]?.count ?? 0 },
  };
}
