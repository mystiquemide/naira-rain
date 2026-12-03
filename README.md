# Naira Rain

Guests spray USD₮ at a Nigerian party from MiniPay. The celebrant gets naira, and an agent pays the DJ and MC from a spend-capped session the celebrant can switch off. Built on Celo mainnet.

Live: https://nairarain.vps2.midelabs.xyz

## Contents

[Try it in 30 seconds](#try-it-in-30-seconds) · [How it works](#how-it-works) · [Judging criteria](#judging-criteria) · [Product screens](#product-screens) · [Onchain proof](#onchain-proof) · [Limits](#honest-limits) · [Run locally](#run-locally)

## Try it in 30 seconds

| Step | Open | You should see |
|---|---|---|
| 1 | [/agent](https://nairarain.vps2.midelabs.xyz/agent) | Agent #10223, its wallet, the Loops tag, and every agent transaction marked tagged (read back from the chain) |
| 2 | [A finished party, proof page](https://nairarain.vps2.midelabs.xyz/e/1e3062f3/proof) | Spray, two Textile conversions, two vendor payouts, each linked to Celoscan |
| 3 | [Same party, live board](https://nairarain.vps2.midelabs.xyz/e/1e3062f3/board) | The guest spray and both vendors marked paid |
| 4 | [/spray](https://nairarain.vps2.midelabs.xyz/spray) | The open demo party. Needs a Celo wallet or MiniPay with USD₮ |

## How it works

1. The celebrant creates a party, picks a naira share, lists vendors and grants the agent an Altana session.
2. Guests scan a QR code and spray in naira. They pay in USD₮, and the amount is priced at the live Textile FX rate.
3. A worker indexes the USD₮ transfers into the celebrant's wallet and shows them on the board.
4. On settle, the agent sells the naira share for cNGN on Textile FX, then pays each vendor in cNGN. Dollars it doesn't convert stay put.

| Part | What it is |
|---|---|
| Wallet | Altana smart agentic wallet. The agent acts through a session key with per-token spend caps, a contract and function allowlist, and an expiry |
| Identity | ERC-8004 agent #10223 on Celo |
| FX | Textile FX RFQ v2, USD₮ to cNGN, signed taker proof, no partner key |
| Attribution | ERC-8021 tag `celo_28beb86ba178` on guest sprays and on every agent transaction |
| Stack | Next.js 16, Tailwind 4, viem, Drizzle on Postgres, a Node worker, vitest |

## Judging criteria

Tracks: Stablecoin Corridors and Altana Smart Agentic Wallets.

| Criterion | Evidence |
|---|---|
| Tagged Textile FX conversion in the product flow | 3 conversions, all tagged ([proof](#onchain-proof)) |
| Local stablecoin payments to a recipient | 6 cNGN payouts totalling ₦6,000, all tagged. Recipient is the builder's own address, see [limits](#honest-limits) |
| ERC-8004 identity | Agent #10223, linked on [/agent](https://nairarain.vps2.midelabs.xyz/agent) |
| Non-custodial wallet under a session key (cap, allowlist, expiry) | Altana session, expires 7 Dec 2026 08:38 UTC |
| Tagged onchain activity | 9 agent transactions plus guest sprays, verified with `@celo/attribution-tags` |
| Named user with a real job | A celebrant who needs naira and vendors paid after the party |

## Product screens

| | |
|---|---|
| ![Landing page](docs/screens/landing.png) | ![Spray page](docs/screens/spray.png) |
| Landing page. The payment-rail diagram shows guests in, the agent in the middle, vendors and kept dollars out | Spray page on a phone. Preset naira amounts, the USD₮ price at today's rate, and plain-language errors |
| ![Live board](docs/screens/board.png) | ![Agent proof](docs/screens/proof.png) |
| Live board for the room. Running naira total, each spray by name, vendors flip to paid | Proof page. Every agent step with status, details and a Celoscan link, plus the session limits |
| ![Celebrant dashboard](docs/screens/dashboard.png) | ![Agent page](docs/screens/agent.png) |
| Celebrant dashboard. Sprayed, converted and kept totals, vendor payments, settle button, QR code | Agent page. Identity, wallet, tag, and a table of every transaction with its tag read from the chain |

## Onchain proof

All on Celo mainnet. Every row carries `celo_28beb86ba178`. Agent rows also carry `naira_rain` and `altana`.

| What | Transaction |
|---|---|
| Guest spray, $0.35 USD₮ | [0x66c528bd...88ea](https://celoscan.io/tx/0x66c528bd35a0315c8aa81edd7010b2ca4aecfcc66a8751ff997a3a7cc4a488ea) |
| Convert $4.27 to ₦6,148.58 cNGN | [0x8ebe9cf3...e614](https://celoscan.io/tx/0x8ebe9cf3e045d5e58a31f65de3bf8404b0e2e73bf66c1de937325a663185e614) |
| Convert $1.46 to ₦2,109.60 cNGN | [0x1f77cd9c...13fa](https://celoscan.io/tx/0x1f77cd9c480968c65ae609e1cba057f8139aa25dd1b8555cd8081c4e396513fa) |
| Convert $1.01 to ₦1,465.36 cNGN | [0xc9bc5623...79a0](https://celoscan.io/tx/0xc9bc562378d070a0e9221a2fb5f26069c497cd9cfcee02197e10c0c277f379a0) |
| Pay DJ ₦1,500 | [0x339c27cc...f90f](https://celoscan.io/tx/0x339c27cc1afff7d5ed7d954b14f23e6e17ba413d41ef4929f2e869b33a8af90f) |
| Pay MC ₦1,000 | [0x174c7b23...8f7f](https://celoscan.io/tx/0x174c7b233959f875b3cfb059261bdf796a2559b6637b39218538a640c3ed8f7f) |

Agent wallet: [0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98](https://celoscan.io/address/0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98). Identity registry: [0x8004A169FB4a3325136EB29fA0ceB6D2e539a432](https://celoscan.io/address/0x8004A169FB4a3325136EB29fA0ceB6D2e539a432). Check any transaction with `verifyTx` from `@celo/attribution-tags`.

## Honest limits

- The demo celebrant wallet is the agent wallet, and the vendor wallets are the builder's own address. No recipient outside the team has been paid yet.
- Demo amounts are cents. The agent works from the whole wallet balance, so the converted totals can be larger than the sprays shown.
- An Altana session can't restrict who receives a payment onchain. The vendor allowlist is checked by the agent before it signs.
- The owner revokes the session from their Altana wallet in one transaction. There is no revoke button in this app.
- The session expires on 7 Dec 2026 at 08:38 UTC.
- Textile FX is thin for USD₮ to cNGN, about $3 to $5 per quote, with a $1 minimum. Smaller naira shares are paid from existing cNGN.
- The session grant and the ERC-8004 registration transactions don't carry the Loops tag, because the SDK sends them untagged.
- Sprays were tested from a desktop Celo wallet. The page loads in MiniPay, but a full MiniPay spray hasn't been tested.
- Unaudited. Not for real money at scale.

## Run locally

```bash
git clone https://github.com/mystiquemide/celo-agent-hack && cd celo-agent-hack
pnpm install
cp .env.example .env   # add your own keys, see the comments inside
pnpm test && pnpm build
pnpm start & pnpm worker
```

Without `DATABASE_URL` the app uses an in-memory database. `scripts/prepare-event.mts <base url> <vendor wallet>` creates a party and stores an agent session.
