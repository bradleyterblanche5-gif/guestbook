import { afterEach, describe, expect, it, vi } from "vitest";

describe("production secret requirements", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  it("throws in production when ADMIN_PASSWORD is missing", async () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://example/db",
    };
    delete process.env.ADMIN_PASSWORD;
    delete process.env.SESSION_SECRET;
    vi.resetModules();
    const { config } = await import("@/lib/config");
    expect(() => config.adminPassword).toThrow(/ADMIN_PASSWORD/);
    expect(() => config.sessionSecret).toThrow(/SESSION_SECRET/);
  });

  it("allows dev fallbacks outside production", async () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://example/db",
    };
    delete process.env.ADMIN_PASSWORD;
    delete process.env.SESSION_SECRET;
    vi.resetModules();
    const { config } = await import("@/lib/config");
    expect(config.adminPassword).toBeTruthy();
    expect(config.sessionSecret).toBeTruthy();
  });

  it("marks cookies Secure only for https site URL", async () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://example/db",
      ADMIN_PASSWORD: "x",
      SESSION_SECRET: "y",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
    };
    vi.resetModules();
    let { config } = await import("@/lib/config");
    expect(config.cookieSecure).toBe(false);

    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    vi.resetModules();
    ({ config } = await import("@/lib/config"));
    expect(config.cookieSecure).toBe(true);
  });
});
