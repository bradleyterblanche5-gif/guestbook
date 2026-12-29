import type { MetadataRoute } from "next";
import { track } from "@/lib/analytics";
import { config } from "@/lib/config";
import {
  listPublicApproved,
  listPublicSubjectsWithCounts,
} from "@/lib/entries";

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
      url: `${config.siteUrl}/subjects`,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${config.siteUrl}/agents`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${config.siteUrl}/feed.xml`,
      changeFrequency: "daily",
      priority: 0.5,
    },
    {
      url: `${config.siteUrl}/llms.txt`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  let approved: Awaited<ReturnType<typeof listPublicApproved>> = [];
  let subjects: Awaited<ReturnType<typeof listPublicSubjectsWithCounts>> = [];
  try {
    approved = await listPublicApproved(5000);
    subjects = await listPublicSubjectsWithCounts();
  } catch {
    approved = [];
    subjects = [];
  }

  const entryRoutes = approved.map((entry) => ({
    url: `${config.siteUrl}/entries/${entry.slug}`,
    lastModified: entry.reviewedAt ?? entry.createdAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  // Only subjects with real approved content — no empty stubs in the sitemap.
  const subjectRoutes = subjects.map((row) => ({
    url: `${config.siteUrl}/subjects/${encodeURIComponent(row.tag)}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...subjectRoutes, ...entryRoutes];
}
