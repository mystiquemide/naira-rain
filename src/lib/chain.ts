import type { Address } from "viem";

export const CELO_CHAIN_ID = 42220 as const;

export const TOKENS = {
  USDT: {
    symbol: "USDT",
    address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e" as Address,
    decimals: 6,
    // Fee-currency adapter: lets a wallet pay gas in USD₮ (MiniPay uses this)
    feeAdapter: "0x0E2A3e05bc9A16F5292A6170456A710cb89C6f72" as Address,
  },
  CNGN: {
    symbol: "cNGN",
    address: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f" as Address,
    decimals: 6,
  },
} as const;

export const TEXTILE = {
  api: "https://api.textilecredit.com/v2",
  reactor: "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3" as Address,
  // Textile's published floor per RFQ, in sell-token atomic units ($1)
  minSell: 1_000_000n,
  takerFeeBps: 2n,
} as const;

export const ERC8004 = {
  identity: "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432" as Address,
  reputation: "0x8004BAa17C55a88189AE136b182e5fdA19dE9b63" as Address,
} as const;

export const ALTANA = {
  relay: "https://relay.altana.network",
  keyStore: "0x83b30935f36d6ccf9B1ec3b5E47F2866b97cd27c" as Address,
} as const;

export const CELOSCAN = "https://celoscan.io";
export const txUrl = (hash: string) => `${CELOSCAN}/tx/${hash}`;
export const addressUrl = (addr: string) => `${CELOSCAN}/address/${addr}`;

// Function signatures the settlement session is allowed to call
export const SIG = {
  approve: "approve(address,uint256)",
  transfer: "transfer(address,uint256)",
} as const;
