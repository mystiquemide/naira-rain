// Rebuilds the granted session from its key file and the grant transaction's block time.
// The grant on Celo already happened, so nothing is sent.
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, http } from "viem";
import { celo } from "viem/chains";
import { signerFromPrivateKey, serializeSession, type Session } from "@altananetwork/sdk";
import { TEXTILE, TOKENS } from "../src/lib/chain";

const GRANT_TX = process.argv[2] as `0x${string}`;
const WALLET = "0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98" as const;

async function main() {
  const key = readFileSync(".session-celo.key", "utf8").trim() as `0x${string}`;
  const signer = signerFromPrivateKey(key);
  const client = createPublicClient({ chain: celo, transport: http("https://forno.celo.org") });
  const block = await client.getBlock({ blockHash: (await client.getTransactionReceipt({ hash: GRANT_TX })).blockHash });
  // The script set expiry = (call time) + 4 days; the block lands a few seconds after the call
  const expiry = Number(block.timestamp) - 15 + 4 * 24 * 60 * 60;

  const session: Session = {
    walletAddress: WALLET,
    signer,
    publicKey: signer.publicKey,
    permissions: {
      calls: [{ to: TOKENS.USDT.address }, { to: TOKENS.CNGN.address }, { to: TEXTILE.reactor }],
      spend: [
        { token: TOKENS.USDT.address, limit: 10_000_000n, period: "day" },
        { token: TOKENS.CNGN.address, limit: 100_000_000_000n, period: "day" },
      ],
    },
    expiry,
  };
  writeFileSync(".session-celo.json", JSON.stringify(serializeSession(session), null, 2), { mode: 0o600 });
  console.log("saved .session-celo.json, expiry", new Date(expiry * 1000).toISOString());
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
