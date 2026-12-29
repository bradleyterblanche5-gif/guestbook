import { trackPublicGet } from "@/lib/analytics";
import { PUBLIC_DISTRIBUTION_CACHE } from "@/lib/cache-headers";
import { getApprovedBySlug, publicEntryFields } from "@/lib/entries";
import {
  checkPublicPageRateLimit,
  publicPageRateLimitedResponse,
} from "@/lib/public-page-rate-limit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const rate = await checkPublicPageRateLimit(request);
  if (!rate.ok) {
    return publicPageRateLimitedResponse(rate, "json");
  }

  const { slug } = await ctx.params;
  const entry = await getApprovedBySlug(slug);
  if (!entry) {
    return new Response("Not found", { status: 404 });
  }

  await trackPublicGet(
    request.headers.get("user-agent"),
    "entry_json",
    "page",
    {
      path: `/entries/${slug}/json`,
      referer: request.headers.get("referer"),
    },
  );

  return Response.json(publicEntryFields(entry), {
    headers: {
      "Cache-Control": PUBLIC_DISTRIBUTION_CACHE,
      "X-Robots-Tag": "all",
    },
  });
}
