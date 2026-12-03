// Mainnet: sends one tagged transaction straight from the agent wallet (approve $3 USD₮ to
// Textile's reactor), then decodes it with verifyTx to confirm the Loops code is in it.
import { createPublicClient, createWalletClient, erc20Abi, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { verifyTx, withAttribution } from "@celo/attribution-tags";
import { TEXTILE, TOKENS, txUrl } from "../src/lib/chain";

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

async function main() {
  const code = need("ATTRIBUTION_CODE");
  const account = privateKeyToAccount(need("AGENT_OPERATOR_PRIVATE_KEY") as `0x${string}`);
  const transport = http("https://forno.celo.org");
  const pub = createPublicClient({ chain: celo, transport });
  const wallet = createWalletClient({ account, chain: celo, transport }).extend(
    withAttribution([code, "naira_rain"]),
  );

  const hash = await wallet.writeContract({
    address: TOKENS.USDT.address,
    abi: erc20Abi,
    functionName: "approve",
    args: [TEXTILE.reactor, 3_000_000n],
  });
  console.log("sent", hash, txUrl(hash));
  const receipt = await pub.waitForTransactionReceipt({ hash });
  console.log("status", receipt.status);

  const tag = await verifyTx({ client: pub, hash });
  console.log("verifyTx:", JSON.stringify(tag));
  if (!tag?.codes.includes(code)) throw new Error("Loops code is NOT in the transaction");
  console.log("OK: Loops code is in the transaction");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
