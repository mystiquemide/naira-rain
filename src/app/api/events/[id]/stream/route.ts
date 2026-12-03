import { desc, eq, gt, and } from "drizzle-orm";
import { getDb, schema } from "@/db/client";

export const dynamic = "force-dynamic";

/** Server-sent events: pushes each new spray to the board as the indexer stores it. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  const enc = new TextEncoder();
  let since = new Date(0);
  const [latest] = await db.select().from(schema.sprays).where(eq(schema.sprays.eventId, id)).orderBy(desc(schema.sprays.blockTime)).limit(1);
  if (latest) since = latest.blockTime;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data, (_, v) => (typeof v === "bigint" ? v.toString() : v))}\n\n`));
      send("hello", { since });
      const timer = setInterval(async () => {
        try {
          const rows = await db
            .select()
            .from(schema.sprays)
            .where(and(eq(schema.sprays.eventId, id), gt(schema.sprays.blockTime, since)))
            .orderBy(schema.sprays.blockTime);
          for (const r of rows) {
            send("spray", r);
            since = r.blockTime;
          }
          controller.enqueue(enc.encode(": ping\n\n"));
        } catch {
          // keep the stream alive, the next tick retries
        }
      }, 2000);
      req.signal.addEventListener("abort", () => {
        clearInterval(timer);
        controller.close();
      });
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" } });
}
