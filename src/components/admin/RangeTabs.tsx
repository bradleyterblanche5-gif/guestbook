import Link from "next/link";
import type { DateRangeKey } from "@/lib/melbourne";

const RANGES: { key: DateRangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "7d" },
  { key: "30d", label: "30d" },
  { key: "all", label: "All" },
];

type Props = {
  basePath: string;
  current: DateRangeKey;
  extraParams?: Record<string, string | undefined>;
};

export function RangeTabs({ basePath, current, extraParams }: Props) {
  return (
    <div className="admin-range-tabs" role="group" aria-label="Date range">
      {RANGES.map((r) => {
        const params = new URLSearchParams();
        params.set("range", r.key);
        if (extraParams) {
          for (const [k, v] of Object.entries(extraParams)) {
            if (v) params.set(k, v);
          }
        }
        const href = `${basePath}?${params.toString()}`;
        return (
          <Link
            key={r.key}
            href={href}
            className={
              current === r.key ? "admin-range-tab active" : "admin-range-tab"
            }
          >
            {r.label}
          </Link>
        );
      })}
    </div>
  );
}
