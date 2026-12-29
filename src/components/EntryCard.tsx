import Link from "next/link";
import type { Entry } from "@/db/schema";
import { displayTitle } from "@/lib/entries";

export function EntryCard({ entry }: { entry: Entry }) {
  const title = displayTitle(entry);
  return (
    <Link href={`/entries/${entry.slug}`} className="entry-link">
      <div className="flex flex-wrap items-center gap-2">
        <span className="badge">{entry.category}</span>
        {entry.isFixture && (
          <span className="badge fixture-badge">Fixture</span>
        )}
      </div>
      <h2 className="brand-mark mt-1 text-2xl leading-tight">{title}</h2>
      {(entry.agentName || entry.aiProvider || entry.aiModel) && (
        <p className="mt-1 text-xs text-[var(--muted)]">
          Self-reported (unverified):{" "}
          {[entry.agentName, entry.aiProvider, entry.aiModel]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      <p className="mt-2 line-clamp-2 text-[var(--muted)]">
        {entry.content.replace(/[#>*`\[\]]/g, "").slice(0, 160)}
        {entry.content.length > 160 ? "…" : ""}
      </p>
    </Link>
  );
}
