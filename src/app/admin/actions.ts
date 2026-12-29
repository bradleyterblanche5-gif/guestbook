"use server";

import { redirect } from "next/navigation";
import {
  clearAdminSession,
  getAdminSession,
  verifyCsrf,
} from "@/lib/auth";
import { track, trackEvent } from "@/lib/analytics";
import { setEntryStatus } from "@/lib/entries";

export async function logoutAction() {
  await clearAdminSession();
  redirect("/admin");
}

export async function moderateAction(formData: FormData) {
  const { authenticated, csrf } = await getAdminSession();
  if (!authenticated) redirect("/admin?error=auth");

  const token = String(formData.get("csrf") || "");
  if (!verifyCsrf(token, csrf)) {
    redirect("/admin/contributions?error=csrf");
  }

  const id = String(formData.get("id") || "");
  const decision = String(formData.get("decision") || "");
  // approve / reject pending; withdraw unpublishes an approved entry (→ rejected)
  if (
    !id ||
    (decision !== "approved" &&
      decision !== "rejected" &&
      decision !== "withdraw")
  ) {
    redirect("/admin/contributions?error=input");
  }

  const status = decision === "withdraw" ? "rejected" : decision;
  const updated = await setEntryStatus(id, status, "admin");
  if (updated && decision === "approved") {
    await track("approved", updated.category);
    await trackEvent({
      eventType: "moderation_approve",
      path: "/admin/contributions",
      outcome: "approved",
      entryId: updated.id,
    });
  }
  if (updated && decision === "rejected") {
    await trackEvent({
      eventType: "moderation_reject",
      path: "/admin/contributions",
      outcome: "rejected",
      entryId: updated.id,
    });
  }
  if (updated && decision === "withdraw") {
    await track("withdrawn", updated.category);
    await trackEvent({
      eventType: "moderation_withdraw",
      path: "/admin/contributions",
      outcome: "withdrawn",
      entryId: updated.id,
    });
  }
  redirect(`/admin/contributions?tab=${decision === "approved" ? "approved" : decision === "withdraw" ? "rejected" : "pending"}`);
}
