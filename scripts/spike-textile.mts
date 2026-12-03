// Read-only probe of Textile FX depth for USD₮ -> cNGN on Celo. No keys, no transactions.
import { TEXTILE, TOKENS } from "../src/lib/chain";

async function preview(sellAmount: bigint) {
  const res = await fetch(`${TEXTILE.api}/rfq/preview`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chainId: 42220,
      sellToken: TOKENS.USDT.address,
      buyToken: TOKENS.CNGN.address,
      sellAmount: sellAmount.toString(),
    }),
  });
  return { status: res.status, body: await res.text() };
}

async function main() {
  for (const usd of [1n, 2n, 3n, 5n]) {
    const r = await preview(usd * 1_000_000n);
    console.log(`$${usd}:`, r.status, r.body.slice(0, 300));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
