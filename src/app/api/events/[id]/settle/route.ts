import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db/client";
import { isAdmin, json } from "@/server/http";

/** "Settle now": flags the event so the worker converts and pays vendors on its next pass. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req)) return json({ error: "unauthorized" }, 401);
  const { id } = await params;
  const db = await getDb();
  const res = await db.update(schema.events).set({ status: "settling" }).where(eq(schema.events.id, id)).returning({ id: schema.events.id });
  return res.length ? json({ ok: true }) : json({ error: "not found" }, 404);
}
