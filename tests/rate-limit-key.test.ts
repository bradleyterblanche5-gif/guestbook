import { describe, expect, it } from "vitest";
import { clientIpFromHeaders } from "@/lib/client-ip";

describe("clientIpFromHeaders", () => {
  it("prefers x-vercel-forwarded-for over spoofable XFF", () => {
    const headers = new Headers({
      "x-forwarded-for": "1.1.1.1, 2.2.2.2",
      "x-vercel-forwarded-for": "9.9.9.9",
    });
    expect(clientIpFromHeaders(headers)).toBe("9.9.9.9");
  });

  it("prefers x-real-ip over XFF", () => {
    const headers = new Headers({
      "x-forwarded-for": "1.1.1.1",
      "x-real-ip": "8.8.8.8",
    });
    expect(clientIpFromHeaders(headers)).toBe("8.8.8.8");
  });

  it("uses the last X-Forwarded-For hop when no platform header exists", () => {
    const headers = new Headers({
      "x-forwarded-for": "spoofed.client, 10.0.0.5",
    });
    expect(clientIpFromHeaders(headers)).toBe("10.0.0.5");
  });

  it("falls back to unknown", () => {
    expect(clientIpFromHeaders(new Headers())).toBe("unknown");
  });
});
