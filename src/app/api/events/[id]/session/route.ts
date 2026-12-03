import { getDb } from "@/db/client";
import { saveSession, sessionInput } from "@/server/events";
import { isAdmin, json } from "@/server/http";

/** The celebrant dashboard posts the serialized, capped session here. It is stored encrypted. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req)) return json({ error: "That token didn't work.", code: "unauthorized" }, 401);
  const { id } = await params;
  const parsed = sessionInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "That request wasn't valid. Check the details and try again.", code: "invalid", field: parsed.error.issues[0]?.path.join(".") }, 400);
  await saveSession(await getDb(), id, parsed.data);
  return json({ ok: true }, 201);
}
