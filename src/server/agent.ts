import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { verifyTx } from "@celo/attribution-tags";
import type { Db } from "../db/client";
import { schema } from "../db/client";
import { ERC8004 } from "../lib/chain";
import { celoClient } from "./indexer";

export const AGENT = {
  id: process.env.AGENT_ID ?? "10223",
  wallet: (process.env.AGENT_WALLET ?? "0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98").toLowerCase(),
  name: "Naira Rain",
  registry: ERC8004.identity,
};

// A transaction's tags never change, so each hash is read from the chain once
const tagCache = new Map<string, string[]>();

async function tagsFor(hash: string): Promise<string[]> {
  const hit = tagCache.get(hash);
  if (hit) return hit;
  try {
    const t = await verifyTx({ client: celoClient(), hash: hash as `0x${string}` });
    const codes = t?.codes ?? [];
    if (codes.length) tagCache.set(hash, codes);
    return codes;
  } catch {
    return [];
  }
}

/** What the agent has done across every event, with each transaction's on-chain tag read back. */
export async function agentView(db: Db) {
  const code = process.env.ATTRIBUTION_CODE ?? "";
  const runs = await db
    .select({
      id: schema.agentRuns.id,
      kind: schema.agentRuns.kind,
      detail: schema.agentRuns.detail,
      txHash: schema.agentRuns.txHash,
      createdAt: schema.agentRuns.createdAt,
      eventName: schema.events.name,
    })
    .from(schema.agentRuns)
    .innerJoin(schema.events, eq(schema.events.id, schema.agentRuns.eventId))
    .where(and(isNotNull(schema.agentRuns.txHash), eq(schema.events.mode, "live")))
    .orderBy(desc(schema.agentRuns.createdAt))
    .limit(40);

  const rows = await Promise.all(
    runs.map(async (r) => {
      const codes = await tagsFor(r.txHash!);
      return { ...r, tagged: !!code && codes.includes(code) };
    }),
  );

  const [paid] = await db
    .select({ count: sql<number>`count(*)::int`, ngn: sql<number>`coalesce(sum(${schema.vendors.amountNgn}), 0)::int` })
    .from(schema.vendors)
    .innerJoin(schema.events, eq(schema.events.id, schema.vendors.eventId))
    .where(and(isNotNull(schema.vendors.paidTx), eq(schema.events.mode, "live")));
  const [sprays] = await db.select({ count: sql<number>`count(*)::int`, usdt: sql<string>`coalesce(sum(${schema.sprays.amountUsdt}), 0)::text` }).from(schema.sprays)
    .innerJoin(schema.events, eq(schema.events.id, schema.sprays.eventId))
    .where(eq(schema.events.mode, "live"));

  return {
    agent: AGENT,
    tag: code,
    totals: { transactions: rows.length, vendorsPaid: paid?.count ?? 0, nairaPaid: paid?.ngn ?? 0, sprays: sprays?.count ?? 0, usdtSprayed: sprays?.usdt ?? "0" },
    rows,
  };
}
