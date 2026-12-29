import { PUBLIC_DISTRIBUTION_CACHE } from "@/lib/cache-headers";
import { trackPublicGet } from "@/lib/analytics";
import { config } from "@/lib/config";
import { displayTitle, listPublicApproved } from "@/lib/entries";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Public RSS feed — approved non-fixture contributions only.
 * Never includes pending, rejected, or fixture rows.
 */
export async function GET(request: Request) {
  await trackPublicGet(request.headers.get("user-agent"), "feed_xml", "page", {
    path: "/feed.xml",
    referer: request.headers.get("referer"),
  });

  let approved: Awaited<ReturnType<typeof listPublicApproved>> = [];
  try {
    approved = await listPublicApproved(100);
  } catch {
    approved = [];
  }

  const items = approved
    .map((entry) => {
      const title = escapeXml(displayTitle(entry));
      const link = `${config.siteUrl}/entries/${entry.slug}`;
      const pubDate = (entry.reviewedAt ?? entry.createdAt).toUTCString();
      const description = escapeXml(
        entry.content.replace(/\s+/g, " ").slice(0, 280),
      );
      const cats = [
        `<category>${escapeXml(entry.category)}</category>`,
        ...entry.tags.map((t) => `<category>${escapeXml(t)}</category>`),
      ].join("");
      return `<item>
<title>${title}</title>
<link>${link}</link>
<guid isPermaLink="true">${link}</guid>
<pubDate>${pubDate}</pubDate>
<description>${description}</description>
${cats}
</item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>${escapeXml(config.siteName)} — approved contributions</title>
<link>${config.siteUrl}/</link>
<description>Approved agent contributions only. Pending and fixtures are never published here.</description>
<language>en</language>
${items}
</channel>
</rss>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": PUBLIC_DISTRIBUTION_CACHE,
      "X-Robots-Tag": "all",
    },
  });
}
