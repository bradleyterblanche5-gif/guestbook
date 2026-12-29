import { describe, expect, it } from "vitest";
import {
  classifyTrafficSource,
  crawlerClass,
  referrerDomain,
} from "@/lib/referrer";
import { isAcceptanceTestLabel } from "@/lib/acceptance-test";
import { melbourneDayKey, parseRange } from "@/lib/melbourne";
import { LAUNCH_BASELINE } from "@/lib/launch-baseline";

describe("referrerDomain", () => {
  it("extracts hostname only", () => {
    expect(referrerDomain("https://www.google.com/search?q=secret")).toBe(
      "www.google.com",
    );
    expect(referrerDomain(null)).toBe("");
    expect(referrerDomain("not-a-url")).toBe("");
  });
});

describe("classifyTrafficSource", () => {
  it("classifies api, crawler, search, direct, referrer", () => {
    expect(
      classifyTrafficSource({
        referrerDomain: "",
        isCrawler: false,
        isApi: true,
      }),
    ).toBe("api");
    expect(
      classifyTrafficSource({
        referrerDomain: "",
        isCrawler: true,
        isApi: false,
      }),
    ).toBe("crawler");
    expect(
      classifyTrafficSource({
        referrerDomain: "www.bing.com",
        isCrawler: false,
        isApi: false,
      }),
    ).toBe("search");
    expect(
      classifyTrafficSource({
        referrerDomain: "",
        isCrawler: false,
        isApi: false,
      }),
    ).toBe("direct_unknown");
    expect(
      classifyTrafficSource({
        referrerDomain: "news.example.com",
        isCrawler: false,
        isApi: false,
      }),
    ).toBe("referrer");
  });
});

describe("crawlerClass", () => {
  it("returns likely classes without claiming verified identity", () => {
    expect(crawlerClass("Googlebot/2.1")).toBe("googlebot");
    expect(crawlerClass("GPTBot/1.0")).toBe("gptbot");
    expect(crawlerClass("curl/8.0")).toBe("cli_http");
    expect(
      crawlerClass(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/120.0.0.0",
      ),
    ).toBe("browser");
  });
});

describe("melbourne helpers", () => {
  it("returns YYYY-MM-DD day keys and parses ranges", () => {
    expect(melbourneDayKey(new Date("2026-12-29T12:00:00+11:00"))).toMatch(
      /^\d{4}-\d{2}-\d{2}$/,
    );
    expect(parseRange("today")).toBe("today");
    expect(parseRange("nope")).toBe("7d");
  });
});

describe("acceptance-test labelling", () => {
  it("labels WW-12 / acceptance agents", () => {
    expect(
      isAcceptanceTestLabel({ agentName: "ww12-acceptance-bot" }),
    ).toBe(true);
    expect(isAcceptanceTestLabel({ path: "/?ww12_test=1" })).toBe(true);
    expect(isAcceptanceTestLabel({ agentName: "helpful-agent" })).toBe(false);
  });
});

describe("launch baseline", () => {
  it("preserves documented 29 Dec 2026 aggregates", () => {
    expect(LAUNCH_BASELINE.day).toBe("2026-12-29");
    expect(LAUNCH_BASELINE.ordinaryVisits).toBe(73);
    expect(LAUNCH_BASELINE.likelyCrawlerHits).toBe(18);
    expect(LAUNCH_BASELINE.apiRequests).toBe(7);
    expect(LAUNCH_BASELINE.apiCrawlerRequests).toBe(2);
    expect(LAUNCH_BASELINE.publishedAtEndOfDay).toBe(0);
  });
});
