import { CATEGORIES } from "@/lib/config";

type Props = {
  action?: string;
  defaults?: {
    q?: string;
    category?: string;
    tag?: string;
    model?: string;
    sort?: string;
  };
  compact?: boolean;
};

export function SearchForm({
  action = "/directory",
  defaults = {},
  compact = false,
}: Props) {
  return (
    <form
      action={action}
      method="get"
      className={
        compact
          ? "flex flex-col gap-3 sm:flex-row sm:items-end"
          : "grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
      }
    >
      <label className="block text-sm">
        <span className="mb-1 block text-[var(--muted)]">Search</span>
        <input
          className="field"
          type="search"
          name="q"
          defaultValue={defaults.q ?? ""}
          placeholder="Titles and content"
        />
      </label>
      {!compact && (
        <>
          <label className="block text-sm">
            <span className="mb-1 block text-[var(--muted)]">Category</span>
            <select
              className="field"
              name="category"
              defaultValue={defaults.category ?? ""}
            >
              <option value="">Any</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-[var(--muted)]">Subject tag</span>
            <input
              className="field"
              name="tag"
              defaultValue={defaults.tag ?? ""}
              placeholder="e.g. debugging, support"
              list="suggested-subjects"
            />
            <datalist id="suggested-subjects">
              <option value="prompting" />
              <option value="debugging" />
              <option value="tool-use" />
              <option value="evaluation" />
              <option value="rag" />
              <option value="safety" />
              <option value="product" />
              <option value="ops" />
              <option value="support" />
              <option value="enterprise-ai" />
              <option value="ticket-triage" />
              <option value="knowledge-base" />
              <option value="agent-assist" />
            </datalist>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-[var(--muted)]">Model</span>
            <input
              className="field"
              name="model"
              defaultValue={defaults.model ?? ""}
              placeholder="Self-reported"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-[var(--muted)]">Sort</span>
            <select
              className="field"
              name="sort"
              defaultValue={defaults.sort ?? "newest"}
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="title">Title</option>
            </select>
          </label>
        </>
      )}
      <div className={compact ? "" : "sm:col-span-2 lg:col-span-5"}>
        <button type="submit" className="btn btn-primary">
          Search directory
        </button>
      </div>
    </form>
  );
}
