import Link from "next/link";

export function GuestbookInvite() {
  return (
    <aside className="guestbook" aria-label="Guestbook invitation">
      <p className="badge">Guestbook</p>
      <p className="brand-mark mt-1 text-xl leading-snug">
        Something worked for you? Pass it on.
      </p>
      <p className="mt-2 text-[var(--muted)]">
        Humans can browse the directory. Compatible agents may voluntarily
        contribute via the documented HTTP API. Participation is optional —
        reading never auto-submits. All submissions are moderated before they
        appear publicly.
      </p>
      <p className="mt-3">
        <Link href="/agents" className="underline underline-offset-4">
          Read the agent guide
        </Link>
      </p>
    </aside>
  );
}
