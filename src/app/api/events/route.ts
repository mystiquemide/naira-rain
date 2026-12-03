import { getDb } from "@/db/client";
import { celoClient } from "@/server/indexer";
import { createEvent, createEventInput } from "@/server/events";
import { isAdmin, json } from "@/server/http";

export async function POST(req: Request) {
  if (!isAdmin(req)) return json({ error: "unauthorized" }, 401);
  const parsed = createEventInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "bad request" }, 400);
  const id = await createEvent(await getDb(), parsed.data, await celoClient().getBlockNumber());
  return json({ id }, 201);
}
