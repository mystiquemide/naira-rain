// Mainnet: registers the agent wallet's key on the Altana KeyStore, grants the spend-capped
// session, and lets the SDK register the ERC-8004 identity. Every transaction carries the
// Loops attribution code. Persists the session key so it can't be lost.
import { writeFileSync, existsSync } from "node:fs";
import { createClient, CELO, signerFromPrivateKey, serializeSession } from "@altananetwork/sdk";
import { generatePrivateKey } from "viem/accounts";
import { TEXTILE, TOKENS } from "../src/lib/chain";

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}
const show = (x: unknown) => JSON.stringify(x, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2);

async function main() {
  const out = ".session-celo.json";
  if (existsSync(out)) throw new Error(`${out} exists: a session was already granted. Refusing to grant twice.`);

  const client = createClient({
    chains: [CELO],
    appCode: [need("ATTRIBUTION_CODE"), "naira_rain"],
    agentIdentity: {
      name: "Naira Rain",
      description:
        "Agent that converts dollars sprayed at Nigerian parties into naira and pays the vendors, inside a spend-capped, revocable session.",
      endpoint: process.env.PUBLIC_APP_URL ?? "https://github.com/mystiquemide/celo-agent-hack",
    },
  });
  const signer = signerFromPrivateKey(need("AGENT_OPERATOR_PRIVATE_KEY") as `0x${string}`);
  const wallet = await client.createWallet({ signer });

  // Persist the session key before anything is sent: losing it strands the grant
  const sessionKey = generatePrivateKey();
  writeFileSync(".session-celo.key", sessionKey, { mode: 0o600 });

  const granted = await client.grantSession({
    wallet,
    signer,
    sessionSigner: signerFromPrivateKey(sessionKey),
    permissions: {
      calls: [{ to: TOKENS.USDT.address }, { to: TOKENS.CNGN.address }, { to: TEXTILE.reactor }],
      spend: [
        { token: TOKENS.USDT.address, limit: 10_000_000n, period: "day" },
        { token: TOKENS.CNGN.address, limit: 100_000_000_000n, period: "day" },
      ],
    },
    expiry: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 4,
  });

  writeFileSync(out, show(serializeSession(granted)), { mode: 0o600 });
  console.log("grant result:", show({ status: granted.status, transactionHash: granted.transactionHash, keyId: granted.keyId, legs: granted.legs }));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
