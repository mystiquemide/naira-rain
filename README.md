# Naira Rain

Spray dollars at a Nigerian party from MiniPay. The celebrant gets naira, and an agent pays the DJ and MC from a spend-capped session the celebrant can switch off. Built on Celo mainnet.

Live: https://nairarain.midelabs.xyz

## Contents

[The problem](#the-problem) · [Try it in 30 seconds](#try-it-in-30-seconds) · [How it works](#how-it-works) · [The agent](#the-agent) · [What we built](#what-we-built) · [Product screens](#product-screens) · [Onchain activity](#onchain-activity) · [How we built it](#how-we-built-it) · [Quality](#quality) · [How it differs](#how-it-differs) · [Honest limits](#honest-limits) · [Run locally](#run-locally)

## The problem

At a Nigerian owambe, guests "spray" cash on the celebrant as the DJ plays. Diaspora guests and friends abroad can't be in the room, and the people who run the night (DJ, MC, band) are paid in naira after the party, often late and by hand.

The celebrant is the user. Their job is simple: receive the money from the night, keep part of it in dollars, and settle the vendors in naira without chasing anyone or touching a spreadsheet. Naira Rain does that job end to end.

## Try it in 30 seconds

| Step | Open | You should see |
|---|---|---|
| 1 | [/try](https://nairarain.midelabs.xyz/try) | Enter your own party and vendors, spray anything up to ₦1,000,000, then run the agent. It uses today's live Textile rate and depth, and moves no money |
| 2 | [/agent](https://nairarain.midelabs.xyz/agent) | Agent #10223, its wallet, the Loops tag, and every agent transaction marked tagged (read back from the chain) |
| 3 | [A finished party, proof page](https://nairarain.midelabs.xyz/e/1e3062f3/proof) | Spray, two Textile conversions, two vendor payouts, each linked to Celoscan |
| 4 | [Same party, live board](https://nairarain.midelabs.xyz/e/1e3062f3/board) | The guest spray and both vendors marked paid |
| 5 | [/spray](https://nairarain.midelabs.xyz/spray) | The open mainnet party. Needs a Celo wallet or MiniPay with USD₮ |

## How it works

```mermaid
flowchart TB
  G["Guest in MiniPay"]

  subgraph Celo["Celo mainnet"]
    W["Celebrant wallet<br/>Altana smart wallet"]
    X["Textile FX<br/>USD₮ to cNGN"]
    V["Vendor wallets<br/>DJ and MC"]
  end

  subgraph Server["Naira Rain server"]
    APP["Next.js app<br/>spray, board, dashboard, proof, agent"]
    DB[("Postgres")]
    I["Indexer<br/>reads transfers every 4s"]
    S["Settle engine<br/>plan, policy check, sign"]
  end

  G -->|"1. sprays USD₮, tagged"| W
  G -->|"opens"| APP
  APP <--> DB
  W -->|"2. transfer events"| I
  I --> DB
  DB --> S
  S -->|"3. sell naira share"| X
  X -->|"cNGN"| W
  S -->|"4. pay vendors"| V
```

1. The celebrant creates a party, picks the naira share, lists vendors and grants the agent an Altana session.
2. Guests scan a QR code and spray in naira. They pay in USD₮, priced at the live Textile FX rate.
3. A worker watches USD₮ transfers into the celebrant wallet and matches each to the guest's name.
4. On settle, the agent converts the naira share and pays each vendor in full or not at all.

## The agent

| Part | Detail |
|---|---|
| Identity | ERC-8004 agent #10223 on the Celo identity registry, shown on [/agent](https://nairarain.midelabs.xyz/agent) |
| Wallet | Altana smart agentic wallet, non-custodial. The agent acts through a session key, never the owner's keys |
| Permissions | Per-token spend caps, an allowlist of contracts and functions (USD₮, cNGN, the Textile reactor), and an expiry. The owner revokes it in one transaction |
| Vendor control | Altana can't limit recipients onchain, so the agent checks every payment against the party's vendor list before it signs |
| FX | Textile FX RFQ v2. USD₮ to cNGN with a signed taker proof, split into chunks that fit the available depth |
| Attribution | ERC-8021 tag `celo_28beb86ba178` on guest sprays and on every agent transaction. Agent transactions also carry `naira_rain` and `altana` |

## What we built

| Area | What is in it |
|---|---|
| Guest spray page | Name field, preset naira amounts, live USD₮ price, wallet and network checks, balance check before sending, plain-language errors, MiniPay fee-in-USD₮ path |
| Live board | Running naira total, each spray by name, vendor payment status, refreshes every two seconds |
| Celebrant dashboard | Sprayed, converted and kept totals, vendor payments, settle button, QR code for guests |
| Proof page | The agent log for a party, session state and limits, every transaction linked |
| Agent page | Identity, wallet, tag, totals and a table of every agent transaction with its tag read from the chain |
| Indexer | Reads USD₮ transfers every 4 seconds, matches guest intents by transaction hash |
| Settle engine | Reads the session, converts in chunks, applies the payment policy, pays vendors, logs each step. Skips conversions under the $1 exchange minimum and pays from existing cNGN |
| Security | Sessions stored encrypted (AES-256-GCM), admin routes behind a bearer token, no private keys on the server except the session signer |
| Deployment | Dockerfile, one container for the app and the worker, Postgres, HTTPS on a custom domain |

## Product screens

| | |
|---|---|
| ![Landing page](docs/screens/landing.png) | ![Spray page](docs/screens/spray.png) |
| Landing page. The payment-rail diagram shows guests in, the agent in the middle, vendors and kept dollars out | Spray page on a phone. Preset naira amounts, the USD₮ price at today's rate, and plain-language errors |
| ![Live board](docs/screens/board.png) | ![Agent proof](docs/screens/proof.png) |
| Live board for the room. Running naira total, each spray by name, vendors flip to paid | Proof page. Every agent step with status, details and a Celoscan link, plus the session limits |
| ![Celebrant dashboard](docs/screens/dashboard.png) | ![Agent page](docs/screens/agent.png) |
| Celebrant dashboard. Sprayed, converted and kept totals, vendor payments, settle button, QR code | Agent page. Identity, wallet, tag, and a table of every transaction with its tag read from the chain |

## Onchain activity

Celo mainnet. Every row carries `celo_28beb86ba178`. Agent rows also carry `naira_rain` and `altana`. So far: 3 guest sprays, 3 Textile conversions, 6 vendor payouts totalling ₦6,000.

| What | Transaction |
|---|---|
| Guest spray, $0.50 | [0xa04991bf...cb55](https://celoscan.io/tx/0xa04991bf9034c962bfa2bb9cc4297e2df5bf7ed3790aee2abef594078863cb55) |
| Guest spray, $0.35 | [0x66c528bd...88ea](https://celoscan.io/tx/0x66c528bd35a0315c8aa81edd7010b2ca4aecfcc66a8751ff997a3a7cc4a488ea) |
| Guest spray, $0.35 | [0x6fab5eb6...43c8](https://celoscan.io/tx/0x6fab5eb642fab1d891d37445db3b553343c9d840f45370949d05bc9ac2b343c8) |
| Convert $4.27 to ₦6,148.58 cNGN | [0x8ebe9cf3...e614](https://celoscan.io/tx/0x8ebe9cf3e045d5e58a31f65de3bf8404b0e2e73bf66c1de937325a663185e614) |
| Convert $1.46 to ₦2,109.60 cNGN | [0x1f77cd9c...13fa](https://celoscan.io/tx/0x1f77cd9c480968c65ae609e1cba057f8139aa25dd1b8555cd8081c4e396513fa) |
| Convert $1.01 to ₦1,465.36 cNGN | [0xc9bc5623...79a0](https://celoscan.io/tx/0xc9bc562378d070a0e9221a2fb5f26069c497cd9cfcee02197e10c0c277f379a0) |
| Pay DJ ₦1,500 | [0xffd5cd25...8256](https://celoscan.io/tx/0xffd5cd25e968c15eb7846fb6151a033cdd604af312fc01e46793ca9522f88256) |
| Pay MC ₦1,000 | [0xc7bed630...2d04](https://celoscan.io/tx/0xc7bed6309ae983d4bef243654b18989e19c9c12897fe62a02f3186caa52e2d04) |
| Pay DJ ₦1,500 | [0x339c27cc...f90f](https://celoscan.io/tx/0x339c27cc1afff7d5ed7d954b14f23e6e17ba413d41ef4929f2e869b33a8af90f) |
| Pay MC ₦1,000 | [0x174c7b23...8f7f](https://celoscan.io/tx/0x174c7b233959f875b3cfb059261bdf796a2559b6637b39218538a640c3ed8f7f) |
| Pay DJ ₦600 | [0x0bcab650...a068a](https://celoscan.io/tx/0x0bcab6508db79d4854008be79f25cf933a14a316634c8933bef36fcb5c8a068a) |
| Pay MC ₦400 | [0x03403dc6...e70f](https://celoscan.io/tx/0x03403dc6c29c00915957845fcbc23a1a20316f39cbaa69e5c22ad9db6306e70f) |

Agent wallet: [0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98](https://celoscan.io/address/0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98). Identity registry: [0x8004A169FB4a3325136EB29fA0ceB6D2e539a432](https://celoscan.io/address/0x8004A169FB4a3325136EB29fA0ceB6D2e539a432). Check any transaction with `verifyTx` from `@celo/attribution-tags`.

## How we built it

1. **Wallet and identity.** Generated the agent wallet, registered ERC-8004 agent #10223, and enrolled the attribution tag.
2. **Spikes on mainnet.** Proved each hop alone before wiring them: a tagged USD₮ to cNGN swap on Textile FX, a tagged approve, then a session-signed payout through Altana.
3. **Altana session.** Granted a spend-capped, allowlisted, expiring session to a dedicated signer and stored it encrypted.
4. **Backend.** Event store, indexer, plan and policy engine, settle engine and a worker, with an in-memory database for tests and Postgres in production.
5. **Frontend.** Spray, board, proof, dashboard and agent screens, with one copy file for every user-facing line.
6. **Hardening.** A copy and accessibility pass: labelled inputs, announced status messages, readable contrast, errors that say what to do next.
7. **Deploy.** Docker build on a VPS behind HTTPS, then three demo parties settled end to end on mainnet, with a fourth left open.
8. **Design.** A light ledger look: white paper, ink text, hairline rules, mono labels, ice and plum panels, a forest footer.

## Quality

| Check | Result |
|---|---|
| Unit and integration tests | 19 passing: payout planning and liquidity caps, payment policy, session encryption, event store, transfer matching |
| Typecheck and production build | Clean |
| Tag verification | Every agent transaction is checked against the chain by `verifyTx` |
| Live runs | Three settled parties on mainnet, plus one open demo party |

## How it differs

| Alternative | What it does | Difference |
|---|---|---|
| Sending USD₮ to the celebrant | Moves dollars, nothing more | Naira conversion and vendor payment are automated and logged |
| Payroll or payout apps | Pay vendors from a company balance | The money comes from guests in the room, and the wallet is owned by the celebrant |
| Agent wallets with a master key | Agent can spend everything | The agent holds a capped, allowlisted, expiring session that can be revoked |
| Tipping tutorials | A transfer and a leaderboard | A full loop: spray, convert at a live rate, pay, prove |

## Honest limits

- The demo celebrant wallet is the agent wallet, and the vendor wallets are the builder's own address. No recipient outside the team has been paid yet.
- The try-it flow is a practice mode. It runs the agent's real plan at the live rate, but a party made by a visitor can't be paid onchain, because the agent can only spend from sessions its own wallet owns. A real self-serve party needs a celebrant-owned Altana session, which isn't built.
- No real party has run on it yet. The activity above is demo parties at cent scale, funded by the builder.
- The agent works from the whole wallet balance, so converted totals can be larger than the sprays shown.
- An Altana session can't restrict who receives a payment onchain. The vendor allowlist is enforced by the agent before it signs.
- The owner revokes the session from their Altana wallet in one transaction. There is no revoke button in this app.
- The session expires on 7 Dec 2026 at 08:38 UTC.
- Textile FX is thin for USD₮ to cNGN, about $3 to $5 per quote, with a $1 minimum. Smaller naira shares are paid from existing cNGN.
- The session grant and the ERC-8004 registration transactions carry no Loops tag, because the SDKs send them untagged.
- Sprays were tested from a desktop Celo wallet. The page loads in MiniPay, but a full MiniPay spray hasn't been tested.
- Unaudited. Not for real money at scale.

## Run locally

```bash
git clone https://github.com/mystiquemide/naira-rain && cd naira-rain
pnpm install
cp .env.example .env   # add your own keys, see the comments inside
pnpm test && pnpm build
pnpm start & pnpm worker
```

MIT licensed. Without `DATABASE_URL` the app uses an in-memory database. `scripts/prepare-event.mts <base url> <vendor wallet> [DJ naira] [MC naira]` creates a party and stores an agent session.
