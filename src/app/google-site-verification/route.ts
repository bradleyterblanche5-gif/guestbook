import { NextResponse } from "next/server";

/**
 * Optional Google Search Console HTML-file verification.
 * Set GOOGLE_SITE_VERIFICATION_FILE to the exact file body Google provides
 * (usually `google-site-verification: <token>`), then point GSC at
 * `/google-site-verification` or use the meta-tag env instead.
 *
 * Prefer `GOOGLE_SITE_VERIFICATION` meta tags in root layout when possible.
 */
export function GET() {
  const body = process.env.GOOGLE_SITE_VERIFICATION_FILE?.trim();
  if (!body) {
    return new NextResponse("Not configured", { status: 404 });
  }
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Robots-Tag": "noindex",
    },
  });
}
