/** Default admin analytics timezone — Australia/Melbourne. */

export const ANALYTICS_TZ = "Australia/Melbourne";

export function formatMelbourne(date: Date): string {
  return new Intl.DateTimeFormat("en-AU", {
    timeZone: ANALYTICS_TZ,
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/** YYYY-MM-DD in Australia/Melbourne. */
export function melbourneDayKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ANALYTICS_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export type DateRangeKey = "today" | "yesterday" | "7d" | "30d" | "all";

export function rangeBounds(
  range: DateRangeKey,
  now = new Date(),
): { start: Date | null; end: Date; label: string } {
  const end = now;
  const startOfMelbourneDay = (d: Date) => {
    // Approximate: convert melbourne day key back to UTC midnight of that civil day
    const key = melbourneDayKey(d);
    // Melbourne is +10/+11 — use noon UTC trick then adjust via formatter
    return new Date(`${key}T00:00:00+11:00`);
  };

  if (range === "all") {
    return { start: null, end, label: "All time" };
  }
  if (range === "today") {
    return {
      start: startOfMelbourneDay(now),
      end,
      label: "Today (Melbourne)",
    };
  }
  if (range === "yesterday") {
    const y = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const start = startOfMelbourneDay(y);
    const endY = startOfMelbourneDay(now);
    return { start, end: endY, label: "Yesterday (Melbourne)" };
  }
  const days = range === "7d" ? 7 : 30;
  return {
    start: new Date(now.getTime() - days * 24 * 60 * 60 * 1000),
    end,
    label: `Last ${days} days`,
  };
}

export function parseRange(raw: string | undefined): DateRangeKey {
  if (
    raw === "today" ||
    raw === "yesterday" ||
    raw === "7d" ||
    raw === "30d" ||
    raw === "all"
  ) {
    return raw;
  }
  return "7d";
}
