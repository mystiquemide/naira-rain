// Mainnet: pays a small cNGN amount through the Altana session, then tries a call the session
// must refuse (a contract that is not on its allowlist). Checks the tag on the relayed tx.
// Usage: tsx scripts/spike-session.mts <recipient> [naira]
import { readFileSync } from "node:fs";
import { createPublicClient, encodeFunctionData, erc20Abi, http, isAddress, parseUnits } from "viem";
import { celo } from "viem/chains";
import { createClient, CELO, deserializeSession, signerFromPrivateKey } from "@altananetwork/sdk";
import { verifyTx } from "@celo/attribution-tags";
import { TOKENS, txUrl } from "../src/lib/chain";

const show = (x: unknown) => JSON.stringify(x, (_, v) => (typeof v === "bigint" ? v.toString() : v), 2);

async function main() {
  const to = process.argv[2] as `0x${string}`;
  const naira = process.argv[3] ?? "500";
  if (!isAddress(to)) throw new Error("recipient is not an address");
  const code = process.env.ATTRIBUTION_CODE;
  if (!code) throw new Error("ATTRIBUTION_CODE is not set");

  const client = createClient({ chains: [CELO], appCode: [code, "naira_rain"] });
  const key = readFileSync(".session-celo.key", "utf8").trim() as `0x${string}`;
  const session = deserializeSession(JSON.parse(readFileSync(".session-celo.json", "utf8")), signerFromPrivateKey(key));
  const pub = createPublicClient({ chain: celo, transport: http("https://forno.celo.org") });

  const balOf = (a: `0x${string}`) =>
    pub.readContract({ address: TOKENS.CNGN.address, abi: erc20Abi, functionName: "balanceOf", args: [a] });
  const before = await balOf(to);

  console.log("1) allowed payment through the session");
  const pay = await client.execute({
    session,
    calls: {
      to: TOKENS.CNGN.address,
      value: 0n,
      data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [to, parseUnits(naira, 6)] }),
    },
  });
  console.log(show(pay));
  console.log("recipient cNGN delta:", (await balOf(to)) - before);

  const hash = (pay as { transactionHash?: `0x${string}` }).transactionHash;
  if (hash) {
    console.log(txUrl(hash));
    console.log("verifyTx:", show(await verifyTx({ client: pub, hash })));
  }

  console.log("2) call outside the allowlist (USDC approve), must be refused");
  try {
    const bad = await client.execute({
      session,
      calls: {
        to: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C",
        value: 0n,
        data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [to, 0n] }),
      },
    });
    console.log("result:", show(bad));
  } catch (e) {
    console.log("refused:", (e as Error).message.slice(0, 300));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
