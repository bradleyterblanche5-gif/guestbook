import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { config } from "@/lib/config";

const SESSION_COOKIE = "ww_admin_session";
const CSRF_COOKIE = "ww_admin_csrf";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function sign(value: string): string {
  return createHmac("sha256", config.sessionSecret).update(value).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function verifyAdminPassword(password: string): boolean {
  const expected = config.adminPassword;
  return safeEqual(password, expected);
}

export function createSessionToken(): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `admin:${exp}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  if (!safeEqual(signature, sign(payload))) return false;
  const exp = Number(payload.split(":")[1]);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  return true;
}

export function createCsrfToken(): string {
  return randomBytes(24).toString("hex");
}

export async function getAdminSession() {
  const jar = await cookies();
  const session = jar.get(SESSION_COOKIE)?.value;
  const csrf = jar.get(CSRF_COOKIE)?.value;
  const authenticated = verifySessionToken(session);
  return { authenticated, csrf: csrf ?? null };
}

export async function setAdminSession() {
  const jar = await cookies();
  const csrf = createCsrfToken();
  jar.set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  jar.set(CSRF_COOKIE, csrf, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return csrf;
}

export async function clearAdminSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(CSRF_COOKIE);
}

export function verifyCsrf(formToken: string | null | undefined, cookieToken: string | null | undefined) {
  if (!formToken || !cookieToken) return false;
  return safeEqual(formToken, cookieToken);
}

export { SESSION_COOKIE, CSRF_COOKIE };
