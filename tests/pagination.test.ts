import { describe, expect, it } from "vitest";
import { config } from "@/lib/config";
import { listEntriesQuerySchema } from "@/lib/validation";

describe("listEntriesQuerySchema pagination bounds", () => {
  it("accepts default page and limit", () => {
    const parsed = listEntriesQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(20);
  });

  it("rejects limit above maxListLimit", () => {
    const result = listEntriesQuerySchema.safeParse({
      limit: String(config.maxListLimit + 1),
    });
    expect(result.success).toBe(false);
  });

  it("rejects page above maxListPage", () => {
    const result = listEntriesQuerySchema.safeParse({
      page: String(config.maxListPage + 1),
    });
    expect(result.success).toBe(false);
  });

  it("accepts boundary max values", () => {
    const parsed = listEntriesQuerySchema.parse({
      page: String(config.maxListPage),
      limit: String(config.maxListLimit),
    });
    expect(parsed.page).toBe(config.maxListPage);
    expect(parsed.limit).toBe(config.maxListLimit);
  });
});
