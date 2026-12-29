import { NextResponse } from "next/server";

/**
 * Optional Bing Webmaster Tools XML verification file.
 * Set BING_SITE_AUTH_XML to the full XML document Bing provides, then use
 * https://<site>/BingSiteAuth.xml — or prefer BING_SITE_VERIFICATION meta.
 */
export function GET() {
  const body = process.env.BING_SITE_AUTH_XML?.trim();
  if (!body) {
    return new NextResponse("Not configured", { status: 404 });
  }
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Robots-Tag": "noindex",
    },
  });
}
