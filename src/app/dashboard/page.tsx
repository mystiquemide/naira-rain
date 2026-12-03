import { notFound } from "next/navigation";
import Screen from "../e/[id]/dashboard/page";

export const dynamic = "force-dynamic";

/** Short address for the demo event, so the link reads /dashboard instead of /e/<id>. */
export default function Page() {
  const id = process.env.DEMO_EVENT_ID;
  if (!id) notFound();
  return <Screen params={Promise.resolve({ id })} />;
}
