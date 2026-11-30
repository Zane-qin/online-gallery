import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const base = "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true, args: ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"] });
const report = { errors: [], routes: [], viewports: [], transitions: [], interactions: [] };

const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const page = await context.newPage();
page.on("pageerror", (error) => report.errors.push({ type: "pageerror", message: error.message }));
page.on("response", (response) => { if (response.status() >= 400) report.errors.push({ type: "http", url: response.url(), status: response.status() }); });
await page.goto(`${base}/`, { waitUntil: "networkidle" });
const paths = await page.locator(".artwork-card").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
for (const path of ["/", "/themes/circumstances", "/themes/connections", "/themes/actions", "/themes/resources", ...paths, "/works/not-found", "/themes/not-found"]) {
  const response = await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  const data = await page.evaluate(() => ({ title: document.title, heading: document.querySelector("h1")?.textContent, overflow: document.documentElement.scrollWidth > innerWidth, images: [...document.images].filter((img) => img.complete && !img.naturalWidth).map((img) => img.currentSrc || img.src) }));
  report.routes.push({ path, status: response?.status(), ...data });
}
await context.close();

for (const viewport of [{ name: "short-mobile", width: 390, height: 600 }, { name: "landscape", width: 844, height: 390 }, { name: "user-browser", width: 1076, height: 699 }, { name: "desktop", width: 1440, height: 900 }]) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: viewport.name === "short-mobile" });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  await p.goto(`${base}/themes/circumstances`, { waitUntil: "networkidle" });
  await p.waitForTimeout(2600);
  const before = await p.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, readMore: document.querySelector(".read-more")?.getBoundingClientRect().toJSON(), caption: document.querySelector(".rope-caption")?.getBoundingClientRect().toJSON(), swayVisible: document.querySelector(".sway-accessible")?.getBoundingClientRect().toJSON() }));
  await p.getByRole("button", { name: "阅读更多 +" }).click();
  await p.waitForTimeout(1300);
  const after = await p.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, collapse: document.querySelector(".read-more")?.getBoundingClientRect().toJSON(), heading: document.querySelector(".collection-heading")?.getBoundingClientRect().toJSON() }));
  await p.screenshot({ path: `docs/audit/${viewport.name}.png`, timeout: 90000 });
  report.viewports.push({ ...viewport, before, after, errors });
  await ctx.close();
}

const ctx = await browser.newContext({ viewport: { width: 1076, height: 699 } });
const p = await ctx.newPage();
await p.goto(`${base}/themes/circumstances`, { waitUntil: "networkidle" });
await p.waitForTimeout(1800);
await p.mouse.move(710, 410);
await p.mouse.wheel(0, 120);
await p.waitForTimeout(350);
await p.mouse.wheel(0, 120);
await p.waitForTimeout(1000);
await p.locator(".rope-caption a").dblclick({ delay: 30 });
await p.waitForTimeout(1800);
report.interactions.push({ name: "caption double click", url: p.url(), errors: [] });
await ctx.close();
await browser.close();
await writeFile("docs/audit/results.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ errors: report.errors, routes: report.routes.filter((route) => route.images.length || route.overflow || route.status !== 200 && !route.path.includes("not-found")), viewports: report.viewports, interactions: report.interactions }, null, 2));
