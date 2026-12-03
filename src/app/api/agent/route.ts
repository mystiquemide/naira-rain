import { getDb } from "@/db/client";
import { agentView } from "@/server/agent";
import { json } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return json(await agentView(await getDb()));
}
