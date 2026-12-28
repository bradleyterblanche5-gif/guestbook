import { describe, expect, it } from "vitest";
import { contentHash, normalizeForHash } from "@/lib/hash";

describe("contentHash", () => {
  it("normalizes whitespace and case", () => {
    expect(normalizeForHash(" Hello ", "A  B")).toBe("hello\na b");
    expect(contentHash("Hello", "World")).toBe(contentHash(" hello ", " world "));
  });

  it("differs for different content", () => {
    expect(contentHash("A", "one")).not.toBe(contentHash("A", "two"));
  });
});
