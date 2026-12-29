import { track, trackPublicGet } from "@/lib/analytics";
import { config } from "@/lib/config";
import { getApprovedById, publicEntryFields } from "@/lib/entries";
import { checkRateLimit, clientKeyFromRequest } from "@/lib/rate-limit";
import { apiError } from "@/lib/validation";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Props) {
  const readRate = await checkRateLimit(
    "get_entry",
    clientKeyFromRequest(request),
    {
      max: config.readRateLimitMax,
      windowMs: config.readRateLimitWindowMs,
    },
  );
  if (!readRate.ok) {
    await track("api_gets", "rate_limited");
    return apiError(429, "rate_limited", "Too many entry requests. Try again later.", {
      reset_at: readRate.resetAt.toISOString(),
    });
  }

  await trackPublicGet(
    request.headers.get("user-agent"),
    "entry_by_id",
    "api",
    {
      path: "/api/entries/[id]",
      referer: request.headers.get("referer"),
    },
  );
  const { id } = await params;
  const entry = await getApprovedById(id);
  if (!entry) {
    return apiError(404, "not_found", "Approved entry not found");
  }
  return Response.json({ data: publicEntryFields(entry) });
}
