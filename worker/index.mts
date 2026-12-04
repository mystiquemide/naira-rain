// Background worker: indexes sprays into the database and settles events flagged "settling".
import { eq } from "drizzle-orm";
import { getDb, schema } from "../src/db/client";
import { celoClient, indexEvent } from "../src/server/indexer";
import { getRate } from "../src/server/rate";
import { settleEvent } from "../src/server/settle";

const INDEX_EVERY_MS = 4_000;
const SETTLE_EVERY_MS = 15_000;

async function main() {
  const db = await getDb();
  const pub = celoClient();
  let lastSettle = 0;
  console.log("worker started");

  for (;;) {
    try {
      const events = await db.select().from(schema.events).where(eq(schema.events.mode, "live"));
      const rate = await getRate().catch(() => undefined);
      for (const ev of events) {
        if (ev.status === "done") continue;
        const added = await indexEvent(db, pub, ev.id, rate?.rateMicro);
        if (added) console.log(`[indexer ${ev.id}] +${added} sprays`);
      }
      if (Date.now() - lastSettle > SETTLE_EVERY_MS) {
        lastSettle = Date.now();
        for (const ev of events.filter((e) => e.status === "settling")) {
          await settleEvent(db, pub, ev.id).catch((e) => console.error(`[agent ${ev.id}]`, e));
        }
      }
    } catch (e) {
      console.error("worker pass failed", e);
    }
    await new Promise((r) => setTimeout(r, INDEX_EVERY_MS));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
