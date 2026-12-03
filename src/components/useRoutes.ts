"use client";
import { usePathname } from "next/navigation";

/** Links between the screens of one party. The demo lives at /spray, /board and so on, any other party under /e/<id>. */
export function useRoutes(id: string) {
  const path = usePathname() ?? "";
  const base = path.startsWith("/e/") ? `/e/${id}` : "";
  return {
    spray: base || "/spray",
    board: `${base}/board`,
    proof: `${base}/proof`,
    dashboard: `${base}/dashboard`,
  };
}
