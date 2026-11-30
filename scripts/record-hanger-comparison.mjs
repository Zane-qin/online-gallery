import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const dir = "docs/acceptance/hanger-comparison";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"] });
const results = [];
for (const target of [
  { name: "source", url: "https://shutabug.com/shop/prints/its-2008-and-youre-watching-mtv" },
  { name: "local", url: "http://127.0.0.1:3000/themes/connections" },
]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, screen: { width: 1440, height: 900 }, deviceScaleFactor: 1, recordVideo: { dir, size: { width: 1440, height: 900 } } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(target.url, { waitUntil: "networkidle", timeout: 90000 });
  await page.waitForTimeout(6000);
  await page.mouse.move(720, 410);
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(400); }
  await page.waitForTimeout(1000);
  await page.mouse.move(750, 400);
  await page.mouse.down();
  for (let x = 750; x > 400; x -= 25) { await page.mouse.move(x, 400, { steps: 2 }); await page.waitForTimeout(40); }
  await page.mouse.up();
  await page.waitForTimeout(2500);
  results.push({ name: target.name, video: await page.video()?.path(), errors, canvas: await page.locator("canvas").first().evaluate((canvas) => canvas.getBoundingClientRect().toJSON()) });
  await context.close();
}
await browser.close();
await writeFile(`${dir}/results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
