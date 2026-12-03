import { getDb } from "@/db/client";
import { eventView } from "@/server/events";
import { json } from "@/server/http";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = await eventView(await getDb(), id);
  return view ? json(view) : json({ error: "That link doesn't match any party.", code: "not_found" }, 404);
}
