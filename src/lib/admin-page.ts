import { getAdminSession } from "@/lib/auth";
import { countByStatus, latestPendingAt } from "@/lib/entries";

export async function loadAdminGate() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return { authenticated: false as const, session };
  }
  const [counts, latest] = await Promise.all([
    countByStatus(),
    latestPendingAt(),
  ]);
  return {
    authenticated: true as const,
    session,
    pendingCount: counts.pending,
    latestPendingAt: latest,
    counts,
  };
}

export function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
