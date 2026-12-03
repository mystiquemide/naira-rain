// Sends a tagged USD₮ transfer to an event's wallet like a guest would, then registers the intent.
// Usage: tsx scripts/test-spray.mts <base url> <event id> <usdt amount> <display name>
import { createWalletClient, erc20Abi, http, parseUnits } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { withAttribution } from "@celo/attribution-tags";
import { TOKENS } from "../src/lib/chain";

async function main() {
  const [base, id, amount, name] = process.argv.slice(2);
  const view = (await (await fetch(`${base}/api/events/${id}`)).json()) as { event: { wallet: `0x${string}` } };
  const wallet = createWalletClient({ account: privateKeyToAccount(process.env.AGENT_OPERATOR_PRIVATE_KEY as `0x${string}`), chain: celo, transport: http("https://forno.celo.org") }).extend(
    withAttribution([process.env.ATTRIBUTION_CODE!, "naira_rain"]),
  );
  const hash = await wallet.writeContract({ address: TOKENS.USDT.address, abi: erc20Abi, functionName: "transfer", args: [view.event.wallet, parseUnits(amount, 6)] });
  console.log("sent", hash);
  const res = await fetch(`${base}/api/events/${id}/intent`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ txHash: hash, displayName: name, amountNgn: Math.round(Number(amount) * 1441) }),
  });
  console.log("intent", res.status);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
