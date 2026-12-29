import { describe, expect, it } from "vitest";
import {
  isSafeSubjectSlug,
  normalizeSubjectTag,
  subjectPath,
} from "@/lib/subject-slug";

describe("subject-slug", () => {
  it("normalizes and validates safe tags", () => {
    expect(normalizeSubjectTag(" Tool Use ")).toBe("tool-use");
    expect(normalizeSubjectTag("enterprise_ai")).toBe("enterprise-ai");
    expect(isSafeSubjectSlug("tool-use")).toBe(true);
    expect(isSafeSubjectSlug("../etc/passwd")).toBe(false);
    expect(isSafeSubjectSlug("")).toBe(false);
    expect(subjectPath("Reliability")).toBe("/subjects/reliability");
  });
});
