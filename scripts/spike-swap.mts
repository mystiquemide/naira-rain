// Mainnet: converts USD₮ to cNGN through Textile RFQ, sent from the agent wallet with the
// Loops tag appended to the swap calldata, then verifies the tag with verifyTx.
// Usage: tsx scripts/spike-swap.mts <usdt amount, e.g. 2>
import { createPublicClient, createWalletClient, erc20Abi, formatUnits, http, parseUnits, toHex, concat } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { toDataSuffix, verifyTx } from "@celo/attribution-tags";
import { TEXTILE, TOKENS, txUrl } from "../src/lib/chain";

function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

async function api(path: string, body?: unknown, claim?: string) {
  const res = await fetch(`${TEXTILE.api}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...(claim ? { "x-rfq-claim": claim } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(75_000),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function main() {
  const amount = parseUnits(process.argv[2] ?? "2", 6);
  const code = need("ATTRIBUTION_CODE");
  const account = privateKeyToAccount(need("AGENT_OPERATOR_PRIVATE_KEY") as `0x${string}`);
  const transport = http("https://forno.celo.org");
  const pub = createPublicClient({ chain: celo, transport });
  const wallet = createWalletClient({ account, chain: celo, transport });

  const nonce = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const issuedAt = Date.now();
  const signature = await account.signTypedData({
    domain: { name: "Textile Taker Control", version: "1", chainId: celo.id },
    types: {
      TakerControl: [
        { name: "taker", type: "address" },
        { name: "chainId", type: "uint256" },
        { name: "nonce", type: "bytes32" },
        { name: "issuedAt", type: "uint256" },
      ],
    },
    primaryType: "TakerControl",
    message: { taker: account.address, chainId: BigInt(celo.id), nonce, issuedAt: BigInt(issuedAt) },
  });

  const before = await pub.readContract({ address: TOKENS.CNGN.address, abi: erc20Abi, functionName: "balanceOf", args: [account.address] });

  const req = await api("/rfq/request", {
    chainId: celo.id,
    sellToken: TOKENS.USDT.address,
    buyToken: TOKENS.CNGN.address,
    sellAmount: amount.toString(),
    taker: account.address,
    takerProof: { nonce, issuedAt, signature },
  });
  const d = req.json?.data;
  if (req.status !== 200 || d?.status !== "quoted") {
    console.log("request failed:", req.status, JSON.stringify(req.json).slice(0, 800));
    return;
  }
  const claim = d.claimToken as string;
  console.log("quote:", JSON.stringify({ ...d.quote, orders: undefined, encodedOrder: undefined, signature: undefined }));
  console.log("transactions keys:", Object.keys(d.transactions ?? {}), "swap keys:", Object.keys(d.transactions?.swap ?? {}));

  const swap = d.transactions.swap as { to: `0x${string}`; data: `0x${string}`; value?: string };
  const allowance = await pub.readContract({ address: TOKENS.USDT.address, abi: erc20Abi, functionName: "allowance", args: [account.address, d.quote.spender] });
  if (allowance < BigInt(d.quote.takerPays)) throw new Error(`allowance ${allowance} is below takerPays ${d.quote.takerPays}`);

  const tagged = concat([swap.data, toDataSuffix([code, "naira_rain"])]);
  const hash = await wallet.sendTransaction({ to: swap.to, data: tagged, value: swap.value ? BigInt(swap.value) : 0n });
  console.log("sent", hash, txUrl(hash));
  const receipt = await pub.waitForTransactionReceipt({ hash });
  console.log("status", receipt.status);

  await api(`/rfq/${d.rfqId}/submit`, { txHash: hash }, claim);
  const st = await api(`/rfq/${d.rfqId}`, undefined, claim);
  console.log("rfq status:", JSON.stringify(st.json?.data?.status ?? st.json).slice(0, 200));

  const after = await pub.readContract({ address: TOKENS.CNGN.address, abi: erc20Abi, functionName: "balanceOf", args: [account.address] });
  console.log("cNGN received:", formatUnits(after - before, 6));
  const tag = await verifyTx({ client: pub, hash });
  console.log("verifyTx:", JSON.stringify(tag));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
