import { and, eq } from "drizzle-orm";
import { createPublicClient, http, parseAbiItem, type PublicClient } from "viem";
import { celo } from "viem/chains";
import type { Db } from "../db/client";
import { schema } from "../db/client";
import { TOKENS } from "../lib/chain";
import { usdtForNaira } from "../lib/money";

const TRANSFER = parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)");
const CHUNK = 5_000n;

export type TransferLog = {
  txHash: string;
  logIndex: number;
  from: string;
  value: bigint;
  blockTime: Date;
};

export function celoClient(): PublicClient {
  return createPublicClient({ chain: celo, transport: http(process.env.CELO_RPC_URL ?? "https://forno.celo.org") }) as PublicClient;
}

/** USD₮ transfers into `wallet` between two blocks, oldest first. */
export async function fetchTransfers(client: PublicClient, wallet: `0x${string}`, from: bigint, to: bigint): Promise<TransferLog[]> {
  const logs = await client.getLogs({ address: TOKENS.USDT.address, event: TRANSFER, args: { to: wallet }, fromBlock: from, toBlock: to });
  const stamps = new Map<bigint, Date>();
  for (const bn of new Set(logs.map((l) => l.blockNumber))) {
    stamps.set(bn, new Date(Number((await client.getBlock({ blockNumber: bn })).timestamp) * 1000));
  }
  return logs.map((l) => ({
    txHash: l.transactionHash.toLowerCase(),
    logIndex: l.logIndex,
    from: l.args.from!.toLowerCase(),
    value: l.args.value!,
    blockTime: stamps.get(l.blockNumber)!,
  }));
}

/** Stores transfers as sprays, matching each to the guest's intent (name, naira shown) by tx hash. */
export async function ingest(db: Db, eventId: string, logs: TransferLog[], rateMicro?: bigint): Promise<number> {
  let added = 0;
  for (const l of logs) {
    const id = `${l.txHash}:${l.logIndex}`;
    const [intent] = await db.select().from(schema.sprayIntents).where(eq(schema.sprayIntents.txHash, l.txHash));
    if (intent && intent.eventId !== eventId) continue;
    const ngn = intent?.amountNgn ?? (rateMicro ? Number((l.value * rateMicro) / 1_000_000n / 1_000_000n) : null);
    const res = await db
      .insert(schema.sprays)
      .values({
        id,
        eventId,
        txHash: l.txHash,
        logIndex: l.logIndex,
        fromWallet: l.from,
        amountUsdt: l.value,
        amountNgn: ngn,
        displayName: intent?.displayName ?? "Anonymous guest",
        blockTime: l.blockTime,
      })
      .onConflictDoNothing()
      .returning({ id: schema.sprays.id });
    added += res.length;
  }
  return added;
}

/** One indexing pass for an event. Returns how many new sprays were stored. */
export async function indexEvent(db: Db, client: PublicClient, eventId: string, rateMicro?: bigint): Promise<number> {
  const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, eventId));
  if (!ev) throw new Error(`Unknown event ${eventId}`);
  const head = await client.getBlockNumber();
  let from = ev.indexedBlock != null ? ev.indexedBlock + 1n : (ev.startBlock ?? head);
  let added = 0;
  while (from <= head) {
    const to = from + CHUNK - 1n < head ? from + CHUNK - 1n : head;
    added += await ingest(db, eventId, await fetchTransfers(client, ev.wallet as `0x${string}`, from, to), rateMicro);
    await db.update(schema.events).set({ indexedBlock: to }).where(and(eq(schema.events.id, eventId)));
    from = to + 1n;
  }
  return added;
}

/** Rough USD₮ price in naira for a guest's chosen amount, rounded up so the celebrant is never short. */
export const priceUsdt = usdtForNaira;
