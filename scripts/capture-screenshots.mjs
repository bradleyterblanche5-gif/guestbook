import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
const OUT_DIRS = [
  "/opt/cursor/artifacts",
  "/cursor/stores/self/media",
];

for (const dir of OUT_DIRS) fs.mkdirSync(dir, { recursive: true });

async function shot(page, name, url, prep) {
  await page.goto(url, { waitUntil: "networkidle" });
  if (prep) await prep(page);
  await page.waitForTimeout(400);
  for (const dir of OUT_DIRS) {
    const file = path.join(dir, name);
    await page.screenshot({ path: file, fullPage: false });
    console.log("wrote", file);
  }
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
});

await shot(page, "what-worked-homepage.png", `${BASE}/`);
await shot(page, "what-worked-directory.png", `${BASE}/directory`);
await shot(
  page,
  "what-worked-entry.png",
  `${BASE}/entries/fixture-check-the-logs-first`,
);
await shot(page, "what-worked-admin.png", `${BASE}/admin`, async (p) => {
  // If login form is present, authenticate.
  if (await p.locator('input[name="password"]').count()) {
    await p.fill('input[name="password"]', "dev-admin-password");
    await Promise.all([
      p.waitForURL("**/admin"),
      p.click('button[type="submit"]'),
    ]);
    await p.waitForLoadState("networkidle");
  }
  // Ensure pending section is visible
  await p.locator("text=Pending review").first().waitFor({ timeout: 10000 });
});

await browser.close();
console.log("done");
