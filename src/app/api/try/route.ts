import { getDb } from "@/db/client";
import { json } from "@/server/http";
import { PracticeError, createPractice, practiceInput } from "@/server/sandbox";

// Per-address creation limit. Resets when the server restarts, which is fine for a practice mode.
const seen = new Map<string, number[]>();
const MAX_PER_HOUR = 10;

function allowed(ip: string) {
  const now = Date.now();
  const hits = (seen.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (hits.length >= MAX_PER_HOUR) return false;
  seen.set(ip, [...hits, now]);
  return true;
}

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (!allowed(ip)) return json({ error: "That's a lot of parties. Try again in a little while.", code: "slow_down" }, 429);
  const parsed = practiceInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "That didn't look right. Check the details and try again.", code: "invalid", field: parsed.error.issues[0]?.path.join(".") }, 400);
  try {
    return json({ id: await createPractice(await getDb(), parsed.data) }, 201);
  } catch (e) {
    if (e instanceof PracticeError) return json({ error: e.message, code: e.code }, 503);
    throw e;
  }
}
