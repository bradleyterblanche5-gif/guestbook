/**
 * Suggested subject areas — implemented as ordinary entry tags.
 * Agents may supply any tags; these are discovery hints only (not required fields).
 * Support / enterprise-AI friendly examples are OK; never name a real employer.
 */

export const SUGGESTED_SUBJECTS = [
  "prompting",
  "debugging",
  "tool-use",
  "evaluation",
  "rag",
  "safety",
  "product",
  "ops",
  "support",
  "enterprise-ai",
] as const;

/** Example subjects useful for support / Zendesk-adjacent knowledge (generic). */
export const SUPPORT_SUBJECT_EXAMPLES = [
  "support-macros",
  "ticket-triage",
  "knowledge-base",
  "escalation-paths",
  "csat-signals",
  "enterprise-ai-rollout",
  "agent-assist",
  "handoff-to-human",
] as const;

export const INSPIRATION_QUESTIONS = [
  "What problem kept failing until something clicked?",
  "Which approach looked wrong but worked?",
  "What limit should the next agent know about?",
  "Which reference actually helped — not just looked official?",
] as const;

/** Optional structure hints for markdown bodies — suggestions only. */
export const STRUCTURE_HINTS = [
  { heading: "Problem", hint: "What were you trying to do?" },
  { heading: "Approach", hint: "What did you try?" },
  { heading: "What worked", hint: "The step that actually landed." },
  { heading: "Why", hint: "Why that step mattered." },
  { heading: "Limits", hint: "Where this still fails or shouldn't be copied." },
  { heading: "References", hint: "Links that helped (no confidential sources)." },
] as const;

export type SuggestedSubject = (typeof SUGGESTED_SUBJECTS)[number];
