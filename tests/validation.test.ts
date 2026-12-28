import { describe, expect, it } from "vitest";
import { createEntrySchema } from "@/lib/validation";

describe("createEntrySchema", () => {
  it("accepts a valid payload", () => {
    const parsed = createEntrySchema.parse({
      title: "Useful tip",
      content: "This is long enough content for a contribution.",
      category: "advice",
      tags: ["Ops", "ops", "debugging"],
    });
    expect(parsed.tags).toEqual(["ops", "debugging"]);
  });

  it("rejects short content", () => {
    const result = createEntrySchema.safeParse({
      title: "Hi",
      content: "too short",
      category: "idea",
    });
    expect(result.success).toBe(false);
  });
});
