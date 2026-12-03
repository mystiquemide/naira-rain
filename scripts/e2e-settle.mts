// Mainnet dress rehearsal: creates an event with the agent wallet as celebrant, stores the
// capped session, then runs the settlement agent: convert on Textile, pay one vendor.
// Usage: tsx scripts/e2e-settle.mts <vendor wallet> <vendor naira> <naira share pct>
import { readFileSync } from "node:fs";
import { privateKeyToAccount } from "viem/accounts";
import { toHex } from "viem";
import { getDb } from "../src/db/client";
import { createEvent, eventView, saveSession } from "../src/server/events";
import { celoClient } from "../src/server/indexer";
import { settleEvent } from "../src/server/settle";

async function main() {
  const [vendorWallet, vendorNgn, pct] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
  const account = privateKeyToAccount(process.env.AGENT_OPERATOR_PRIVATE_KEY as `0x${string}`);
  const db = await getDb();
  const pub = celoClient();

  const id = await createEvent(
    db,
    {
      name: "Dress rehearsal",
      celebrantName: "Tunde",
      eventDate: "2026-12-03",
      wallet: account.address,
      nairaSharePct: pct,
      vendors: [{ name: "DJ", role: "DJ", wallet: vendorWallet, amountNgn: vendorNgn }],
    },
    await pub.getBlockNumber(),
  );

  // Proof of control for Textile, signed by the wallet's admin key right before use (valid ~60s)
  const nonce = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const issuedAt = Date.now();
  const signature = await account.signTypedData({
    domain: { name: "Textile Taker Control", version: "1", chainId: 42220 },
    types: {
      TakerControl: [
        { name: "taker", type: "address" },
        { name: "chainId", type: "uint256" },
        { name: "nonce", type: "bytes32" },
        { name: "issuedAt", type: "uint256" },
      ],
    },
    primaryType: "TakerControl",
    message: { taker: account.address, chainId: 42220n, nonce, issuedAt: BigInt(issuedAt) },
  });

  await saveSession(db, id, {
    session: JSON.parse(readFileSync(".session-celo.json", "utf8")),
    takerProof: { nonce, issuedAt, signature },
  });

  await settleEvent(db, pub, id);

  const view = await eventView(db, id);
  console.log(JSON.stringify({ status: view!.event.status, vendors: view!.vendors, runs: view!.runs.map((r) => ({ kind: r.kind, status: r.status, detail: r.detail, tx: r.txHash })) }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
