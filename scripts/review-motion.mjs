import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const base = "docs/acceptance/video-review";
await mkdir(base, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"] });
const results = [];

for (const target of [
  { name: "source", url: "https://shutabug.com/shop/prints/its-2008-and-youre-watching-mtv", expand: "Read more +", collapse: "Collapse −" },
  { name: "local", url: "http://127.0.0.1:3000/themes/connections", expand: "阅读更多 +", collapse: "收起 −" },
]) {
  const dir = `${base}/${target.name}`;
  await mkdir(dir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir, size: { width: 1440, height: 900 } } });
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(target.url, { waitUntil: "networkidle", timeout: 90000 });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${dir}/01-initial.png` });
  await page.mouse.move(710, 410);
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(260);
    await page.screenshot({ path: `${dir}/02-wheel-${i}.png` });
  }
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${dir}/03-wheel-settled.png` });
  await page.mouse.move(730, 400);
  await page.mouse.down();
  for (let x = 730; x > 360; x -= 30) {
    await page.mouse.move(x, 400, { steps: 2 });
    await page.waitForTimeout(40);
  }
  await page.mouse.up();
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${dir}/04-drag-immediate.png` });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${dir}/05-drag-settled.png` });
  await page.getByRole("button", { name: target.expand }).click();
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${dir}/06-expand-active.png` });
  await page.waitForTimeout(1100);
  await page.screenshot({ path: `${dir}/07-expand-settled.png` });
  await page.getByRole("button", { name: target.collapse }).click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${dir}/08-collapse-settled.png` });
  results.push({ target: target.name, errors, video: await page.video()?.path() });
  await context.close();
}
await browser.close();
await writeFile(`${base}/results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
