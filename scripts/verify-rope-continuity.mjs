import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const dir = "docs/acceptance/rope-continuity";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, screen: { width: 1440, height: 900 }, deviceScaleFactor: 1, recordVideo: { dir, size: { width: 1440, height: 900 } } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
await page.goto("http://127.0.0.1:3000/themes/connections", { waitUntil: "networkidle" });
await page.waitForFunction(() => document.querySelector(".rope-experience")?.getAttribute("data-scene-ready") === "true");
await page.waitForTimeout(1800);
await page.mouse.move(710, 410);
for (let i = 0; i < 3; i++) {
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(260);
}
await page.waitForTimeout(900);
await page.mouse.move(730, 400);
await page.mouse.down();
for (let x = 730; x > 360; x -= 30) {
  await page.mouse.move(x, 400, { steps: 2 });
  await page.waitForTimeout(40);
}
await page.mouse.up();
await page.waitForTimeout(1100);
await page.getByRole("button", { name: "阅读更多 +" }).click();
await page.waitForTimeout(1250);
await page.getByRole("button", { name: "收起 −" }).click();
await page.waitForTimeout(1000);
const report = { errors, caption: await page.locator(".rope-caption h2").textContent(), canvas: await page.locator("canvas").evaluate((canvas) => canvas.getBoundingClientRect().toJSON()) };
await writeFile(`${dir}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
await context.close();
await browser.close();
