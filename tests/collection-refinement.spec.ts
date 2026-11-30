import { test, expect } from "@playwright/test";

const base = "http://127.0.0.1:3000";

test("wind-chime sway responds to drag and settles", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/themes/connections`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1600);
  await page.mouse.move(720, 410);
  await page.getByRole("button", { name: "停止风铃效果" }).click();
  await expect(page.locator(".rope-sway-meter")).toHaveAttribute("aria-label", "风铃摆动强度 0%");
  const settled = Number((await page.locator(".rope-sway-meter").getAttribute("aria-label"))?.match(/(\d+)%/)?.[1] || 0);
  await page.getByRole("button", { name: "开启风铃效果" }).click();
  await page.mouse.down();
  for (let x = 720; x > 380; x -= 25) { await page.mouse.move(x, 410, { steps: 2 }); await page.waitForTimeout(30); }
  await page.mouse.up();
  const peak = Number((await page.locator(".rope-sway-meter").getAttribute("aria-label"))?.match(/(\d+)%/)?.[1] || 0);
  expect(settled).toBe(0);
  expect(peak).toBeGreaterThan(settled);
  const caption = await page.locator(".rope-caption").boundingBox();
  const sway = await page.locator(".sway-accessible").boundingBox();
  expect(caption && sway && caption.y + caption.height < sway.y).toBeTruthy();
});

test("collection list matches measured row layout and has working links", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/themes/connections`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "列表", exact: true }).click();
  await expect(page.locator(".collection-list-row")).toHaveCount(11);
  const first = page.locator(".collection-list-row").first();
  const thumb = first.locator(".collection-list-thumb");
  await expect(thumb).toHaveCSS("width", "368px");
  const columns = await first.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" "));
  expect(columns[0]).toBe("368px");
  expect(columns.length).toBe(4);
  await first.click();
  await expect(page).toHaveURL(/\/works\/connections-/);
});

test("shared artwork transition originates from the collection", async ({ page }) => {
  await page.goto(`${base}/themes/connections`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.locator(".rope-caption a").click();
  await expect(page).toHaveURL(/\/works\/connections-/);
  await expect(page.locator(".detail-image img")).toBeVisible();
  const stored = await page.evaluate(() => sessionStorage.getItem("mini-goose:return"));
  expect(stored).toContain("connections");
});

test("canvas artwork click opens detail and returns to the same collection", async ({ page }) => {
  await page.setViewportSize({ width: 1076, height: 699 });
  await page.goto(`${base}/themes/circumstances`, { waitUntil: "networkidle" });
  await expect(page.locator(".rope-experience")).toHaveAttribute("data-scene-ready", "true");
  await page.waitForTimeout(1800);
  await page.mouse.click(538, 440);
  await expect(page).toHaveURL(/\/works\/circumstances-01/);
  await expect(page.locator(".detail-back")).toContainText("返回处境主题");
  await page.locator(".detail-back").click();
  await expect(page).toHaveURL(`${base}/themes/circumstances`);
  await expect(page.locator(".rope-caption h2")).toHaveText("低电量 · 水滴 · LiFePO4");
});

test("clicking an adjacent work chooses the nearest circular slot", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/themes/connections`, { waitUntil: "networkidle" });
  await expect(page.locator(".rope-experience")).toHaveAttribute("data-scene-ready", "true");
  await page.waitForTimeout(1500);
  for (let index = 0; index < 13; index++) {
    await page.getByRole("button", { name: "下一件作品" }).click();
    await page.waitForTimeout(480);
  }
  await page.waitForTimeout(800);
  const before = await page.locator(".rope-caption h2").textContent();
  await page.mouse.click(1200, 420);
  await page.waitForTimeout(1200);
  const after = await page.locator(".rope-caption h2").textContent();
  expect(after).not.toBe(before);
  await page.screenshot({ path: "docs/acceptance/layout-refinement/nearest-circular-slot.png" });
});

test("mobile webkit layout and reduced-motion transition remain readable", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
  const page = await context.newPage();
  await page.goto(`${base}/themes/connections`, { waitUntil: "networkidle" });
  await expect(page.locator(".collection-list-page")).toBeVisible();
  await expect(page.locator(".collection-list-row")).toHaveCount(11);
  const thumb = page.locator(".collection-list-thumb").first();
  await expect(thumb).toHaveCSS("width", "184px");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
  await context.close();
});
