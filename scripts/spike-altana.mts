// Altana spike, step 1: counterfactual wallet + fee currencies + grant quote. Sends no transaction.
import { createClient, CELO, signerFromPrivateKey } from "@altananetwork/sdk";
import { ALTANA, TEXTILE, TOKENS } from "../src/lib/chain";

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

async function main() {
  const pk = need("AGENT_OPERATOR_PRIVATE_KEY") as `0x${string}`;
  const client = createClient({ chains: [CELO], appCode: [need("ATTRIBUTION_CODE"), "naira_rain"] });
  const signer = signerFromPrivateKey(pk);

  const wallet = await client.createWallet({ signer });
  console.log("wallet address:", wallet.address);

  console.log("fee currencies:", JSON.stringify(await client.feeCurrencies(), (_, v) => (typeof v === "bigint" ? v.toString() : v), 2));

  const quote = await client.quoteGrantSession({
    wallet,
    signer,
    permissions: {
      calls: [{ to: TOKENS.USDT.address }, { to: TOKENS.CNGN.address }, { to: TEXTILE.reactor }],
      spend: [
        { token: TOKENS.USDT.address, limit: 10_000_000n, period: "day" },
        { token: TOKENS.CNGN.address, limit: 100_000_000_000n, period: "day" },
      ],
    },
    expiry: Math.floor(Date.now() / 1000) + 60 * 60 * 24,
    feeToken: process.env.FEE_TOKEN as `0x${string}` | undefined,
  });
  console.log("grant quote:", JSON.stringify(quote, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2));
  void ALTANA;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
