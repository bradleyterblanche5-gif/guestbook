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
  if (!id || (decision !== "approved" && decision !== "rejected")) {
    redirect("/admin?error=input");
  }

  const updated = await setEntryStatus(id, decision, "admin");
  if (updated && decision === "approved") {
    await track("approved", updated.category);
  }
  redirect("/admin");
}
