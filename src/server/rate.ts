import { CELO_CHAIN_ID, TEXTILE, TOKENS } from "../lib/chain";

export type RateQuote = {
  /** cNGN per 1 USD₮, 6-decimal fixed point (fee included, so it is what the celebrant nets) */
  rateMicro: bigint;
  /** Most USD₮ Textile will quote right now, atomic */
  availableSell: bigint;
  fetchedAt: number;
};

type PreviewBody = {
  data?: { status: string; sellAmount?: string; buyAmount?: string; availableSellAmount?: string };
};

async function preview(sell: bigint): Promise<PreviewBody["data"]> {
  const res = await fetch(`${TEXTILE.api}/rfq/preview`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chainId: CELO_CHAIN_ID,
      sellToken: TOKENS.USDT.address,
      buyToken: TOKENS.CNGN.address,
      sellAmount: sell.toString(),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Textile preview failed: ${res.status}`);
  return ((await res.json()) as PreviewBody).data;
}

let cache: RateQuote | undefined;
const TTL_MS = 15_000;

/** Live USD₮ to cNGN rate and depth from Textile's unauthenticated preview. Cached briefly. */
export async function getRate(force = false): Promise<RateQuote> {
  if (!force && cache && Date.now() - cache.fetchedAt < TTL_MS) return cache;
  const one = TEXTILE.minSell;
  const p = await preview(one);
  if (p?.status !== "preview" || !p.buyAmount || !p.sellAmount) {
    throw new Error("Textile has no quote for USD₮ to cNGN right now");
  }
  const rateMicro = (BigInt(p.buyAmount) * 1_000_000n) / BigInt(p.sellAmount);
  // Ask for a large size: a no_quote answer carries the real depth
  const big = await preview(1_000_000_000n);
  const availableSell =
    big?.status === "preview" ? 1_000_000_000n : big?.availableSellAmount ? BigInt(big.availableSellAmount) : one;
  cache = { rateMicro, availableSell, fetchedAt: Date.now() };
  return cache;
}
