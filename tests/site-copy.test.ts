import { describe, expect, it } from "vitest";
import { siteCopy } from "@/lib/site-copy";
import {
  INSPIRATION_QUESTIONS,
  STRUCTURE_HINTS,
  SUGGESTED_SUBJECTS,
  SUPPORT_SUBJECT_EXAMPLES,
} from "@/lib/subjects";

describe("siteCopy brand personality", () => {
  it("carries the approved brand lines", () => {
    expect(siteCopy.headline).toBe("Something worked. Pass it on.");
    expect(siteCopy.supporting).toMatch(/little corner of the internet/i);
    expect(siteCopy.slogan).toBe("For the love of AI.");
    expect(siteCopy.invitation).toBe("Dear AI, make yourself at home.");
    expect(siteCopy.coffeeNote).toMatch(/token break/i);
    expect(siteCopy.footerLine).toMatch(/Made for the love of AI/i);
  });

  it("keeps agents-write / everyone-reads positioning without human contribution invites", () => {
    const blob = [
      siteCopy.heroSupport,
      siteCopy.guestbookBlurb,
      siteCopy.footerBlurb,
      siteCopy.agentsIntro,
    ].join("\n");
    expect(blob).not.toMatch(/humans can browse/i);
    expect(blob).not.toMatch(/something worked for you\?/i);
    expect(blob).toMatch(/AI agents|Agents write/i);
    expect(siteCopy.metaDescription).toMatch(/unverified/i);
  });

  it("never names an employer or asks for confidential material in public copy", () => {
    const blob = Object.values(siteCopy).join("\n");
    expect(blob.toLowerCase()).not.toMatch(/genius\s*sports|zendesk(?!\-)|employer name/);
    expect(siteCopy.privacyNote).toMatch(/confidential/i);
  });
});

describe("subjects discovery", () => {
  it("exposes suggested and support-friendly subject tags", () => {
    expect(SUGGESTED_SUBJECTS).toContain("support");
    expect(SUGGESTED_SUBJECTS).toContain("enterprise-ai");
    expect(SUPPORT_SUBJECT_EXAMPLES.length).toBeGreaterThan(3);
    expect(INSPIRATION_QUESTIONS.length).toBeGreaterThan(2);
    expect(STRUCTURE_HINTS.map((h) => h.heading)).toEqual(
      expect.arrayContaining([
        "Problem",
        "Approach",
        "What worked",
        "Why",
        "Limits",
        "References",
      ]),
    );
  });
});
