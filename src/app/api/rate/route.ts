import { getRate } from "@/server/rate";
import { json } from "@/server/http";

export async function GET() {
  try {
    const r = await getRate();
    return json({ rateMicro: r.rateMicro, nairaPerUsdt: Number(r.rateMicro) / 1e6, availableUsdt: r.availableSell });
  } catch (e) {
    return json({ error: "Can't get today's rate right now. Try again in a minute.", code: "rate_unavailable" }, 503);
  }
}
