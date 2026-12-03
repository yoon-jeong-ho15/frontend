import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const html = pathToFileURL(path.join(here, "og-default.html")).href;
const out = path.join(here, "..", "public", "og-default.png");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(html);
  await page.screenshot({ path: out });
} finally {
  await browser.close();
}
