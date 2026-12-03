// Creates an event on a running deployment and hands it the capped session plus a Textile
// proof of control. Usage: tsx scripts/prepare-event.mts <base url> <vendor wallet> [DJ naira] [MC naira]
import { readFileSync } from "node:fs";
import { keccak256, toHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";

async function main() {
  const [base, vendorWallet] = [process.argv[2], process.argv[3]];
  const [dj, mc] = [Number(process.argv[4] ?? 1500), Number(process.argv[5] ?? 1000)];
  const admin = { authorization: `Bearer ${process.env.ADMIN_TOKEN}`, "content-type": "application/json" };
  const account = privateKeyToAccount(process.env.AGENT_OPERATOR_PRIVATE_KEY as `0x${string}`);

  const created = await fetch(`${base}/api/events`, {
    method: "POST",
    headers: admin,
    body: JSON.stringify({
      name: "Naira Rain Demo Night",
      celebrantName: "Tunde",
      eventDate: "2026-12-05",
      wallet: account.address,
      nairaSharePct: 60,
      vendors: [
        { name: "DJ Jazzy", role: "DJ", wallet: vendorWallet, amountNgn: dj },
        { name: "MC Bola", role: "MC", wallet: vendorWallet, amountNgn: mc },
      ],
    }),
  });
  const { id } = (await created.json()) as { id: string };
  if (!id) throw new Error(`create failed: ${created.status}`);

  // nonce = keccak(secret) lets Textile accept this proof for its ~12h grant window
  const nonceSecret = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const nonce = keccak256(nonceSecret);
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

  const stored = await fetch(`${base}/api/events/${id}/session`, {
    method: "POST",
    headers: admin,
    body: JSON.stringify({
      session: JSON.parse(readFileSync(".session-celo.json", "utf8")),
      takerProof: { nonce, issuedAt, signature, nonceSecret },
    }),
  });
  console.log("event", id, "session stored:", stored.status);
  console.log(`${base}/e/${id}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
