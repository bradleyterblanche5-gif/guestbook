import type { MetadataRoute } from "next";
import { config } from "@/lib/config";
import { listPublicApproved } from "@/lib/entries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const approved = await listPublicApproved(5000);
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
  ];
  const entryRoutes = approved.map((entry) => ({
    url: `${config.siteUrl}/entries/${entry.slug}`,
    lastModified: entry.reviewedAt ?? entry.createdAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));
  return [...staticRoutes, ...entryRoutes];
}
