"use server";

import { redirect } from "next/navigation";
import {
  clearAdminSession,
  getAdminSession,
  setAdminSession,
  verifyAdminPassword,
  verifyCsrf,
} from "@/lib/auth";
import { track } from "@/lib/analytics";
import { setEntryStatus } from "@/lib/entries";

export async function loginAction(formData: FormData) {
  const password = String(formData.get("password") || "");
  if (!verifyAdminPassword(password)) {
    redirect("/admin?error=invalid");
  }
  await setAdminSession();
  redirect("/admin");
}

export async function logoutAction() {
  await clearAdminSession();
  redirect("/admin");
}

export async function moderateAction(formData: FormData) {
  const { authenticated, csrf } = await getAdminSession();
  if (!authenticated) redirect("/admin?error=auth");

  const token = String(formData.get("csrf") || "");
  if (!verifyCsrf(token, csrf)) {
    redirect("/admin?error=csrf");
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
    redirect("/admin?error=input");
  }

  const status = decision === "withdraw" ? "rejected" : decision;
  const updated = await setEntryStatus(id, status, "admin");
  if (updated && decision === "approved") {
    await track("approved", updated.category);
  }
  if (updated && decision === "withdraw") {
    await track("withdrawn", updated.category);
  }
  redirect("/admin");
}
