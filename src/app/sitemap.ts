import type { MetadataRoute } from "next";
import { track } from "@/lib/analytics";
import { config } from "@/lib/config";
import { listPublicApproved } from "@/lib/entries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await track("page_views", "sitemap");
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${config.siteUrl}/`, changeFrequency: "daily", priority: 1 },
    {
      url: `${config.siteUrl}/directory`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${config.siteUrl}/agents`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${config.siteUrl}/llms.txt`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  // During `next build` page collection there may be no reachable DB.
  // Sitemap is force-dynamic; runtime requests still list approved entries.
  let approved: Awaited<ReturnType<typeof listPublicApproved>> = [];
  try {
    approved = await listPublicApproved(5000);
  } catch {
    approved = [];
  }

  const entryRoutes = approved.map((entry) => ({
    url: `${config.siteUrl}/entries/${entry.slug}`,
    lastModified: entry.reviewedAt ?? entry.createdAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));
  return [...staticRoutes, ...entryRoutes];
}
