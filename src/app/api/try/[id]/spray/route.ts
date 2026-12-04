import { getDb } from "@/db/client";
import { json } from "@/server/http";
import { getRate } from "@/server/rate";
import { PracticeError, practiceSprayInput, spray } from "@/server/sandbox";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = practiceSprayInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Pick an amount between ₦100 and ₦1,000,000.", code: "invalid" }, 400);
  const rate = await getRate().catch(() => null);
  if (!rate) return json({ error: "Can't get today's rate right now. Try again in a minute.", code: "rate_unavailable" }, 503);
  try {
    await spray(await getDb(), id, parsed.data, rate.rateMicro);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof PracticeError) return json({ error: e.message, code: e.code }, e.code === "not_found" ? 404 : 409);
    throw e;
  }
}
