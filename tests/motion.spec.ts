import { test, expect } from "@playwright/test";

const base = "http://127.0.0.1:3000";

test("wheel and drag stay inside gallery and canvas artwork opens detail", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.mouse.move(720, 410);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.mouse.move(670, 370);
  await page.mouse.down();
  for (let x = 670; x <= 900; x += 23) { await page.mouse.move(x, 370, { steps: 2 }); await page.waitForTimeout(35); }
  await page.mouse.up();
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator(".gallery-theme-progress button.active")).toBeVisible();
  await page.waitForTimeout(7000);
  await page.mouse.click(960, 380);
  await expect(page.locator(".gallery-controls")).toContainText("再次点击作品");
  await page.waitForTimeout(1000);
  await page.mouse.click(960, 380);
  await page.waitForTimeout(800);
  expect(page.url()).toMatch(/\/(works|themes)\//);
  expect(errors).toEqual([]);
});

test("collection reverse navigation never produces an invalid artwork index", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${base}/themes/circumstances`, { waitUntil: "networkidle" });
  await expect(page.locator(".rope-caption h2")).toBeVisible();
  for (let i = 0; i < 12; i++) await page.getByRole("button", { name: "上一件作品" }).click();
  await page.waitForTimeout(900);
  await expect(page.locator(".rope-caption h2")).toBeVisible();
  expect(errors).toEqual([]);
});

test("rope supports wheel, drag, sway, expansion and real selected work", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/themes/connections`, { waitUntil: "networkidle" });
  const first = await page.locator(".rope-caption h2").textContent();
  await page.mouse.move(720, 430);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(700);
  await expect(page.locator(".rope-caption h2")).toHaveText(first || "");
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(220); }
  await page.waitForTimeout(700);
  await expect(page.locator(".rope-caption h2")).not.toHaveText(first || "");
  await page.mouse.move(700, 400);
  await page.mouse.down();
  for (let x = 700; x > 430; x -= 30) { await page.mouse.move(x, 400, { steps: 2 }); await page.waitForTimeout(35); }
  await page.mouse.up();
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: "阅读更多 +" }).click();
  await expect(page.getByRole("button", { name: "收起 −" })).toBeVisible();
  await page.getByRole("button", { name: "停止风铃效果" }).click();
  await expect(page.getByRole("button", { name: "开启风铃效果" })).toHaveAttribute("aria-pressed", "false");
  await page.locator(".rope-caption a").click();
  await expect(page).toHaveURL(/\/works\/connections-/);
  await expect.poll(() => page.locator(".detail-image img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  expect(errors).toEqual([]);
});
