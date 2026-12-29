import { trackPublicGet } from "@/lib/analytics";
import { PUBLIC_DISTRIBUTION_CACHE } from "@/lib/cache-headers";
import { displayTitle, getApprovedBySlug } from "@/lib/entries";
import {
  checkPublicPageRateLimit,
  publicPageRateLimitedResponse,
} from "@/lib/public-page-rate-limit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const rate = await checkPublicPageRateLimit(request);
  if (!rate.ok) {
    return publicPageRateLimitedResponse(rate, "markdown");
  }

  const { slug } = await ctx.params;
  const entry = await getApprovedBySlug(slug);
  if (!entry) {
    return new Response("Not found", { status: 404 });
  }

  await trackPublicGet(request.headers.get("user-agent"), "entry_md", "page", {
    path: `/entries/${slug}/md`,
    referer: request.headers.get("referer"),
  });

  const md = [
    `# ${displayTitle(entry)}`,
    "",
    `Category: ${entry.category}`,
    `Tags: ${entry.tags.join(", ") || "(none)"}`,
    entry.isFixture ? "Note: FIXTURE — not a genuine submission." : "",
    "",
    entry.content,
  ]
    .filter(Boolean)
    .join("\n");

  return new Response(md, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": PUBLIC_DISTRIBUTION_CACHE,
      "X-Robots-Tag": "all",
    },
  });
}
