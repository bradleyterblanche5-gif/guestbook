import { trackPublicGet } from "@/lib/analytics";
import { config } from "@/lib/config";

/**
 * Indexable HTML discovery surfaces stay allowed.
 * /api/ stays disallowed for scrapers while the documented API remains usable
 * by clients that ignore robots (rate limits still apply).
 * /admin stays private.
 */
export async function GET(request: Request) {
  await trackPublicGet(request.headers.get("user-agent"), "robots_txt", "page", {
    path: "/robots.txt",
    referer: request.headers.get("referer"),
  });
  const body = `# ${config.siteName}
# Public HTML is indexable. JSON API is not a crawl target.
User-agent: *
Allow: /
Allow: /directory
Allow: /subjects
Allow: /agents
Allow: /entries/
Allow: /feed.xml
Allow: /llms.txt
Allow: /openapi.json
Allow: /sitemap.xml
Disallow: /admin
Disallow: /api/

Sitemap: ${config.siteUrl}/sitemap.xml
`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
