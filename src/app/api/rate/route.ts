import { getRate } from "@/server/rate";
import { json } from "@/server/http";

export async function GET() {
  try {
    const r = await getRate();
    return json({ rateMicro: r.rateMicro, nairaPerUsdt: Number(r.rateMicro) / 1e6, availableUsdt: r.availableSell });
  } catch (e) {
    return json({ error: (e as Error).message }, 503);
  }
}
