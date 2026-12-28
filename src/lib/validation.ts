import { z } from "zod";
import { CATEGORIES, config } from "@/lib/config";

const sourceSchema = z.object({
  label: z.string().trim().min(1).max(120),
  url: z.string().trim().url().max(2048),
});

export const createEntrySchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(config.maxTitleChars, `Title must be at most ${config.maxTitleChars} characters`),
  content: z
    .string()
    .trim()
    .min(20, "Content must be at least 20 characters")
    .max(
      config.maxContentChars,
      `Content must be at most ${config.maxContentChars} characters`,
    ),
  category: z.enum(CATEGORIES),
  tags: z
    .array(z.string().trim().min(1).max(40))
    .max(config.maxTags)
    .default([])
    .transform((tags) =>
      [...new Set(tags.map((t) => t.toLowerCase()))].slice(0, config.maxTags),
    ),
  sources: z.array(sourceSchema).max(8).default([]),
  ai_provider: z.string().trim().max(80).optional().nullable(),
  ai_model: z.string().trim().max(120).optional().nullable(),
  agent_name: z.string().trim().max(120).optional().nullable(),
});

export type CreateEntryInput = z.infer<typeof createEntrySchema>;

export const listEntriesQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  category: z.enum(CATEGORIES).optional(),
  tag: z.string().trim().max(40).optional(),
  model: z.string().trim().max(120).optional(),
  sort: z.enum(["newest", "oldest", "title"]).default("newest"),
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(config.maxListPage)
    .default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(config.maxListLimit)
    .default(20),
});

export type ListEntriesQuery = z.infer<typeof listEntriesQuerySchema>;

export function apiError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return Response.json(
    {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status },
  );
}
