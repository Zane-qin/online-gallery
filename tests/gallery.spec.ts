import { test, expect } from "@playwright/test";

const base = "http://127.0.0.1:3000";

for (const viewport of [{ name: "desktop", width: 1440, height: 900 }, { name: "mobile", width: 390, height: 844 }]) {
  test(`${viewport.name}: complete gallery flow`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize(viewport);
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await expect(page.locator(".gallery-title-block h1")).toHaveText("处境");
    await expect(page.locator("canvas").first()).toBeVisible();
    await page.screenshot({ path: `docs/acceptance/round-2/home-${viewport.name}.png` });
    await page.getByRole("button", { name: "下一主题" }).click();
    await expect(page.locator(".gallery-title-block h1")).toHaveText("连接", { timeout: 10000 });
    await page.getByRole("button", { name: "下一主题" }).click();
    await expect(page.locator(".gallery-title-block h1")).toHaveText("行动", { timeout: 10000 });
    await page.getByRole("button", { name: "下一主题" }).click();
    await expect(page.locator(".gallery-title-block h1")).toHaveText("资源", { timeout: 10000 });
    await page.getByRole("link", { name: "进入这个主题" }).click();
    await expect(page).toHaveURL(/\/themes\/resources$/);
    await expect(page.locator(".rope-caption h2")).toBeVisible();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `docs/acceptance/round-2/collection-${viewport.name}.png` });
    await page.locator(".rope-caption a").click();
    await expect(page).toHaveURL(/\/works\/resources-/);
    await expect(page.locator(".detail-image img")).toBeVisible();
    await expect.poll(() => page.locator(".detail-image img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(page.locator(".detail-story h1")).not.toBeEmpty();
    await page.screenshot({ path: `docs/acceptance/round-2/detail-${viewport.name}.png`, fullPage: true });
    await page.getByRole("link", { name: "mini鹅画廊首页" }).click();
    await page.getByRole("button", { name: "列表", exact: true }).click();
    await expect(page.locator(".artwork-grid .artwork-card")).toHaveCount(35);
    const dimensions = await page.evaluate(() => ({ viewport: window.innerWidth, content: document.documentElement.scrollWidth }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
    expect(errors).toEqual([]);
  });
}

test("list fallback exposes every work and deep links work", async ({ page }) => {
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "列表", exact: true }).click();
  await expect(page.locator(".artwork-grid .artwork-card")).toHaveCount(35);
  await page.goto(`${base}/works/actions-08`);
  await expect(page.locator(".detail-story h1")).toHaveText("我还有一个世界比分数有趣");
  await expect(page.locator(".detail-artist")).toHaveText("刘梓端");
});

test("reduced motion defaults to accessible list", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await expect(page.locator(".gallery-list-view")).toBeVisible();
  await expect(page.locator(".gallery-experience")).toHaveCount(0);
  await expect(page.locator(".artwork-grid .artwork-card")).toHaveCount(35);
});
