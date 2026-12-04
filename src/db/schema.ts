import { bigint, index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

// Money columns store 6-decimal atomic units as text-backed bigint.
const amount = (name: string) => bigint(name, { mode: "bigint" });

export const events = pgTable("events", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  celebrantName: text("celebrant_name").notNull(),
  eventDate: text("event_date").notNull(),
  /** The celebrant's Altana wallet. Sprays are sent here. */
  wallet: text("wallet").notNull(),
  nairaSharePct: integer("naira_share_pct").notNull().default(60),
  status: text("status").notNull().default("setup"), // setup | live | settling | done
  /** live parties move real money. practice parties are simulated and never touch the chain. */
  mode: text("mode").notNull().default("live"), // live | practice
  /** Last block the indexer has fully read for this event's wallet */
  indexedBlock: bigint("indexed_block", { mode: "bigint" }),
  /** Block the event was created at, where indexing starts */
  startBlock: bigint("start_block", { mode: "bigint" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const vendors = pgTable(
  "vendors",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id").notNull().references(() => events.id),
    name: text("name").notNull(),
    role: text("role").notNull().default(""),
    wallet: text("wallet").notNull(),
    amountNgn: integer("amount_ngn").notNull(),
    paidTx: text("paid_tx"),
  },
  (t) => [index("vendors_event_idx").on(t.eventId)],
);

export const sprays = pgTable(
  "sprays",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id").notNull().references(() => events.id),
    txHash: text("tx_hash").notNull(),
    logIndex: integer("log_index").notNull().default(0),
    fromWallet: text("from_wallet").notNull(),
    amountUsdt: amount("amount_usdt").notNull(),
    /** Naira value at the rate shown to the guest */
    amountNgn: integer("amount_ngn"),
    displayName: text("display_name").notNull().default("Anonymous guest"),
    blockTime: timestamp("block_time", { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex("sprays_tx_log_idx").on(t.txHash, t.logIndex),
    index("sprays_event_idx").on(t.eventId),
  ],
);

/** A guest tells us "this tx hash is mine, call me X" before the indexer sees it. */
export const sprayIntents = pgTable(
  "spray_intents",
  {
    txHash: text("tx_hash").primaryKey(),
    eventId: text("event_id").notNull().references(() => events.id),
    displayName: text("display_name").notNull(),
    amountNgn: integer("amount_ngn"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

export const agentRuns = pgTable(
  "agent_runs",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id").notNull().references(() => events.id),
    kind: text("kind").notNull(), // convert | payout | policy_block | revoke_detected | error
    status: text("status").notNull(), // ok | failed | skipped
    txHash: text("tx_hash"),
    detail: text("detail").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("runs_event_idx").on(t.eventId)],
);

export const sessions = pgTable("sessions", {
  eventId: text("event_id").primaryKey().references(() => events.id),
  /** AES-GCM encrypted serialized Altana session */
  encrypted: text("encrypted").notNull(),
  expiry: integer("expiry").notNull(),
  /** AES-GCM encrypted Textile takerProof JSON (nonce, issuedAt, signature, nonceSecret) */
  encryptedProof: text("encrypted_proof"),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
});
