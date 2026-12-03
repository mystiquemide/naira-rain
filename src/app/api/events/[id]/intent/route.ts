import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { intentInput } from "@/server/events";
import { json } from "@/server/http";

/** A guest says "this tx is mine, call me X". The indexer joins it to the transfer by tx hash. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = intentInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "That request wasn't valid. Check the details and try again.", code: "invalid", field: parsed.error.issues[0]?.path.join(".") }, 400);
  const db = await getDb();
  const [ev] = await db.select({ id: schema.events.id }).from(schema.events).where(eq(schema.events.id, id));
  if (!ev) return json({ error: "That link doesn't match any party.", code: "not_found" }, 404);
  const txHash = parsed.data.txHash.toLowerCase();
  await db
    .insert(schema.sprayIntents)
    .values({ txHash, eventId: id, displayName: parsed.data.displayName, amountNgn: parsed.data.amountNgn })
    .onConflictDoNothing();
  return json({ ok: true }, 201);
}
