import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { encodeFunctionData, erc20Abi, type PublicClient } from "viem";
import { createClient, CELO, deserializeSession, signerFromPrivateKey } from "@altananetwork/sdk";
import type { Db } from "../db/client";
import { schema } from "../db/client";
import { CELO_CHAIN_ID, TEXTILE, TOKENS } from "../lib/chain";
import { buildPlan, checkPolicy, type Policy, type Vendor } from "../lib/plan";
import { decrypt } from "./crypto";
import { getRate } from "./rate";
import { naira, nairaFrom, usdFrom } from "../lib/copy";

const TEXTILE_TIMEOUT_MS = 75_000;

type Run = typeof schema.agentRuns.$inferInsert;

async function log(db: Db, eventId: string, kind: Run["kind"], status: Run["status"], detail: string, txHash?: string) {
  await db.insert(schema.agentRuns).values({ id: randomUUID(), eventId, kind, status, detail, txHash });
  console.log(`[agent ${eventId}] ${kind} ${status} ${detail}`);
}

async function textile(path: string, body?: unknown, claim?: string) {
  const res = await fetch(`${TEXTILE.api}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...(claim ? { "x-rfq-claim": claim } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(TEXTILE_TIMEOUT_MS),
  });
  return { status: res.status, json: (await res.json().catch(() => ({}))) as any };
}

const transfer = (to: `0x${string}`, amount: bigint) => ({
  to: TOKENS.CNGN.address,
  value: 0n,
  data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [to, amount] }),
});

/**
 * Converts the celebrant's naira share on Textile (in chunks, the book is thin) and pays each
 * vendor in cNGN through the capped Altana session. Every step is checked against the session's
 * policy first and logged. Safe to run again: it only spends what is still unpaid.
 */
export async function settleEvent(db: Db, pub: PublicClient, eventId: string): Promise<void> {
  const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, eventId));
  if (!ev) throw new Error(`Unknown event ${eventId}`);
  const [row] = await db.select().from(schema.sessions).where(eq(schema.sessions.eventId, eventId));
  if (!row || row.revokedAt) return void (await log(db, eventId, "error", "failed", "The agent can't act. The host hasn't set it up, or switched it off."));

  const wallet = ev.wallet as `0x${string}`;
  const vendorRows = await db.select().from(schema.vendors).where(eq(schema.vendors.eventId, eventId));
  const unpaidRows = vendorRows.filter((v) => !v.paidTx);
  const vendors: Vendor[] = unpaidRows.map((v) => ({ id: v.id, name: v.name, wallet: v.wallet as `0x${string}`, amountNgn: v.amountNgn }));

  const owner = signerFromPrivateKey(process.env.AGENT_SESSION_KEY as `0x${string}`);
  const session = deserializeSession(JSON.parse(decrypt(row.encrypted)), owner);
  const client = createClient({ chains: [CELO], appCode: [process.env.ATTRIBUTION_CODE!, "naira_rain"] });

  const policy: Policy = {
    allowedTargets: new Set([TOKENS.USDT.address, TOKENS.CNGN.address, TEXTILE.reactor].map((a) => a.toLowerCase())),
    allowedRecipients: new Set([wallet, ...vendorRows.map((v) => v.wallet)].map((a) => a.toLowerCase())),
    remaining: new Map(),
    expiry: row.expiry,
  };
  const now = () => Math.floor(Date.now() / 1000);

  const balance = (token: `0x${string}`) => pub.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [wallet] });

  // 1. Convert
  const rate = await getRate(true);
  const usdt = await balance(TOKENS.USDT.address);
  const plan = buildPlan({ usdtBalance: usdt, nairaSharePct: ev.nairaSharePct, vendors, rateMicro: rate.rateMicro });
  let wantConvert = plan.convertUsdt;
  if (wantConvert === 0n && plan.reason) await log(db, eventId, "convert", "skipped", plan.reason);

  const proofBlob = row.encryptedProof ? JSON.parse(decrypt(row.encryptedProof)) : undefined;
  while (wantConvert >= TEXTILE.minSell) {
    const live = await getRate(true);
    const chunk = wantConvert < live.availableSell ? wantConvert : live.availableSell;
    if (chunk < TEXTILE.minSell) {
      await log(db, eventId, "convert", "skipped", `The exchange can only take ${usdFrom(chunk)} right now, below its $1 minimum. The agent will try again later.`);
      break;
    }
    const req = await textile("/rfq/request", {
      chainId: CELO_CHAIN_ID,
      sellToken: TOKENS.USDT.address,
      buyToken: TOKENS.CNGN.address,
      sellAmount: chunk.toString(),
      taker: wallet,
      ...(proofBlob ? { takerProof: proofBlob } : {}),
    });
    const d = req.json?.data;
    if (req.status !== 200 || d?.status !== "quoted") {
      console.error(`[textile ${eventId}] ${req.status} ${JSON.stringify(req.json).slice(0, 300)}`);
      await log(db, eventId, "convert", "failed", "The exchange didn't give a price. The agent will try again.");
      break;
    }
    const calls = [d.transactions.approval, d.transactions.swap].filter(Boolean) as { to: `0x${string}`; data: `0x${string}`; value?: string }[];
    const verdict = checkPolicy(calls.map((c) => ({ to: c.to })), policy, now());
    if (!verdict.ok) {
      console.warn(`[policy ${eventId}] ${verdict.reason}`);
      await log(db, eventId, "policy_block", "failed", "Blocked: the session's limits don't allow that, so the agent didn't do it.");
      break;
    }
    const res = await client.execute({ session, calls: calls.map((c) => ({ to: c.to, data: c.data, value: c.value ? BigInt(c.value) : 0n })) });
    if (res.status !== "CONFIRMED") {
      await log(db, eventId, "convert", "failed", "The swap didn't confirm. The agent will try again.");
      break;
    }
    const hash = (res as { transactionHash?: string }).transactionHash;
    if (hash) await textile(`/rfq/${d.rfqId}/submit`, { txHash: hash }, d.claimToken);
    await log(db, eventId, "convert", "ok", `Sold ${usdFrom(chunk)} for ${nairaFrom(d.quote.buyAmount)}`, hash);
    wantConvert -= chunk;
  }

  // 2. Pay vendors from what the wallet actually holds, in full or not at all
  const cngn = await balance(TOKENS.CNGN.address);
  let available = cngn;
  for (const v of unpaidRows) {
    const owed = BigInt(v.amountNgn) * 1_000_000n;
    if (owed > available) {
      await log(db, eventId, "payout", "skipped", `${v.name} needs ${naira(v.amountNgn)} but only ${nairaFrom(available)} is left. More sprays will cover it.`);
      continue;
    }
    const call = transfer(v.wallet as `0x${string}`, owed);
    const verdict = checkPolicy([{ to: call.to, recipient: v.wallet as `0x${string}` }], policy, now());
    if (!verdict.ok) {
      console.warn(`[policy ${eventId}] ${verdict.reason}`);
      await log(db, eventId, "policy_block", "failed", "Blocked: the session's limits don't allow that, so the agent didn't do it.");
      continue;
    }
    const res = await client.execute({ session, calls: call });
    if (res.status !== "CONFIRMED") {
      await log(db, eventId, "payout", "failed", `The payment to ${v.name} didn't confirm. The agent will try again.`);
      continue;
    }
    const hash = (res as { transactionHash?: string }).transactionHash ?? null;
    await db.update(schema.vendors).set({ paidTx: hash ?? "confirmed" }).where(eq(schema.vendors.id, v.id));
    available -= owed;
    await log(db, eventId, "payout", "ok", `Paid ${v.name} ${naira(v.amountNgn)}`, hash ?? undefined);
  }

  const remaining = (await db.select().from(schema.vendors).where(eq(schema.vendors.eventId, eventId))).filter((v) => !v.paidTx);
  await db.update(schema.events).set({ status: remaining.length ? "settling" : "done" }).where(eq(schema.events.id, eventId));
}
