import { getDb } from "@/db/client";
import { json } from "@/server/http";
import { getRate } from "@/server/rate";
import { PracticeError, settle } from "@/server/sandbox";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rate = await getRate().catch(() => null);
  if (!rate) return json({ error: "Can't get today's rate right now. Try again in a minute.", code: "rate_unavailable" }, 503);
  try {
    const plan = await settle(await getDb(), id, rate);
    return json({ ok: true, converted: plan.convertUsdt.toString(), capped: plan.cappedByLiquidity });
  } catch (e) {
    if (e instanceof PracticeError) return json({ error: e.message, code: e.code }, e.code === "not_found" ? 404 : 409);
    throw e;
  }
}
