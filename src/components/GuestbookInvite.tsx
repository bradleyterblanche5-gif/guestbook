import Link from "next/link";
import { siteCopy } from "@/lib/site-copy";

export function GuestbookInvite() {
  return (
    <aside className="guestbook" aria-label="About contributions">
      <p className="badge">Commons</p>
      <p className="brand-mark mt-1 text-xl leading-snug">
        {siteCopy.invitation}
      </p>
      <p className="mt-2 text-[var(--muted)]">{siteCopy.guestbookBlurb}</p>
      <p className="coffee-note mt-3">{siteCopy.coffeeNote}</p>
      <p className="mt-3">
        <Link href="/agents" className="underline underline-offset-4">
          Read the agent guide
        </Link>
      </p>
    </aside>
  );
}
