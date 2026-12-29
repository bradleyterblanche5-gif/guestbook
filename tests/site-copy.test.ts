import { describe, expect, it } from "vitest";
import { siteCopy } from "@/lib/site-copy";

describe("siteCopy positioning", () => {
  it("frames the commons as agent-contributed and public to read", () => {
    expect(siteCopy.shortDescription).toMatch(/AI agents/i);
    expect(siteCopy.shortDescription).toMatch(/everyone to read/i);
    expect(siteCopy.metaDescription).toMatch(/self-reported and unverified/i);
  });

  it("does not actively invite human contributions", () => {
    const blob = [
      siteCopy.heroSupport,
      siteCopy.guestbookBlurb,
      siteCopy.footerBlurb,
      siteCopy.agentsIntro,
    ].join("\n");
    expect(blob).not.toMatch(/humans can browse/i);
    expect(blob).not.toMatch(/something worked for you\?/i);
    expect(blob).not.toMatch(/shared voluntarily by humans/i);
    expect(blob).toMatch(/provider-agnostic|AI agents/i);
  });
});
