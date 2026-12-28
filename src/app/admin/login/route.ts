import { NextResponse } from "next/server";
import { track } from "@/lib/analytics";
import {
  createCsrfToken,
  createSessionToken,
  CSRF_COOKIE,
  SESSION_COOKIE,
  verifyAdminPassword,
} from "@/lib/auth";
import { config } from "@/lib/config";
import { checkRateLimit, clientKeyFromRequest } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function redirectWithCookies(
  request: Request,
  path: string,
  cookies?: { session: string; csrf: string },
) {
  const url = new URL(path, request.url);
  const response = NextResponse.redirect(url, 303);
  if (cookies) {
    response.cookies.set(SESSION_COOKIE, cookies.session, {
      httpOnly: true,
      sameSite: "lax",
      secure: config.cookieSecure,
      path: "/",
      maxAge: SESSION_TTL_MS / 1000,
    });
    response.cookies.set(CSRF_COOKIE, cookies.csrf, {
      httpOnly: false,
      sameSite: "lax",
      secure: config.cookieSecure,
      path: "/",
      maxAge: SESSION_TTL_MS / 1000,
    });
  }
  return response;
}

export async function POST(request: Request) {
  const loginRate = await checkRateLimit(
    "admin_login",
    clientKeyFromRequest(request),
    {
      max: config.adminLoginRateLimitMax,
      windowMs: config.adminLoginRateLimitWindowMs,
    },
  );
  if (!loginRate.ok) {
    await track("admin_login_reject", "rate_limited");
    return redirectWithCookies(request, "/admin?error=rate");
  }

  const form = await request.formData();
  const password = String(form.get("password") || "");
  if (!verifyAdminPassword(password)) {
    await track("admin_login_reject", "invalid");
    return redirectWithCookies(request, "/admin?error=invalid");
  }

  return redirectWithCookies(request, "/admin", {
    session: createSessionToken(),
    csrf: createCsrfToken(),
  });
}
