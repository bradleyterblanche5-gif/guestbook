import { describe, expect, it } from "vitest";
import { isLikelyCrawler } from "@/lib/crawler";

describe("isLikelyCrawler", () => {
  it("treats common bots and CLI agents as crawler-like", () => {
    expect(isLikelyCrawler("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(
      true,
    );
    expect(isLikelyCrawler("GPTBot/1.0")).toBe(true);
    expect(isLikelyCrawler("curl/8.5.0")).toBe(true);
    expect(isLikelyCrawler("python-requests/2.31.0")).toBe(true);
    expect(isLikelyCrawler("bingbot/2.0")).toBe(true);
  });

  it("does not treat ordinary browsers as crawlers", () => {
    expect(
      isLikelyCrawler(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0",
      ),
    ).toBe(false);
    expect(isLikelyCrawler(null)).toBe(false);
  });
});
