import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const dir = "docs/acceptance/video-review/local-fixed";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, screen: { width: 1440, height: 900 }, deviceScaleFactor: 1, recordVideo: { dir, size: { width: 1440, height: 900 } } });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
await page.goto("http://127.0.0.1:3000/themes/connections", { waitUntil: "networkidle" });
await page.waitForFunction(() => { const canvas = document.querySelector("canvas"); return canvas && canvas.getBoundingClientRect().width === 1440 && canvas.getBoundingClientRect().height === 900; });
await page.waitForTimeout(1800);
await page.mouse.move(710, 410);
for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(260); }
await page.waitForTimeout(900);
await page.mouse.move(730, 400);
await page.mouse.down();
for (let x = 730; x > 360; x -= 30) { await page.mouse.move(x, 400, { steps: 2 }); await page.waitForTimeout(40); }
await page.mouse.up();
await page.waitForTimeout(1100);
await page.getByRole("button", { name: "阅读更多 +" }).click();
await page.waitForTimeout(1250);
await page.getByRole("button", { name: "收起 −" }).click();
await page.waitForTimeout(1000);
await page.screenshot({ path: `${dir}/final.png`, timeout: 90000 });
const measurements = await page.evaluate(() => ({ viewport: [innerWidth, innerHeight], canvas: document.querySelector("canvas")?.getBoundingClientRect().toJSON(), scroll: scrollY }));
console.log(JSON.stringify({ errors, measurements }));
await writeFile(`${dir}/report.json`, JSON.stringify({ errors, measurements }, null, 2));
await context.close();
await browser.close();
