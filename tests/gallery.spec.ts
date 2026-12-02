import { test, expect } from "@playwright/test";

const base = "http://127.0.0.1:3000";

for (const viewport of [{ name: "desktop", width: 1440, height: 900 }, { name: "mobile", width: 390, height: 844 }]) {
  test(`${viewport.name}: complete gallery flow`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize(viewport);
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("处境");
    await expect(page.locator("canvas").first()).toBeVisible();
    await page.screenshot({ path: `docs/acceptance/round-2/home-${viewport.name}.png` });
    await page.getByRole("button", { name: "下一主题" }).click();
    await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("连接", { timeout: 10000 });
    await page.getByRole("button", { name: "下一主题" }).click();
    await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("行动", { timeout: 10000 });
    await page.getByRole("button", { name: "下一主题" }).click();
    await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("资源", { timeout: 10000 });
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
    await page.goto(`${base}/works`, { waitUntil: "networkidle" });
    await expect(page.locator(".artwork-grid .artwork-card")).toHaveCount(35);
    const dimensions = await page.evaluate(() => ({ viewport: window.innerWidth, content: document.documentElement.scrollWidth }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
    expect(errors).toEqual([]);
  });
}

test("bottom theme navigation emphasizes current theme and follows continuous walking", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await expect(page.locator(".gallery-theme-progress strong")).toHaveText(["处境", "连接", "行动", "资源"]);
  const progress = () => page.locator(".gallery-theme-progress").evaluate((element) => Number(element.style.getPropertyValue("--walk-progress")));
  await expect.poll(progress).toBeGreaterThan(0);
  const before = await progress();
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 120);
  await expect.poll(progress).toBeGreaterThan(before);
  await page.locator(".gallery-theme-progress button").nth(2).click();
  await expect(page.locator(".gallery-title-block .gallery-subtitle")).toHaveText("一只蜂鸟的穿行", { timeout: 10000 });
  await expect(page.locator(".gallery-theme-progress button").nth(2)).toHaveAttribute("aria-current", "step");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".gallery-theme-progress")).toBeVisible();
  const size = await page.locator(".gallery-theme-progress").evaluate((element) => ({ width: element.clientWidth, content: element.scrollWidth }));
  expect(size.content).toBeLessThanOrEqual(size.width + 1);
});

test("theme jump travels directly from the current angle without resetting to the first theme", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  const progress = () => page.locator(".gallery-theme-progress").evaluate((element) => Number(element.style.getPropertyValue("--walk-progress")));
  await page.locator(".gallery-theme-progress button").nth(1).click();
  await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("连接", { timeout: 10000 });
  await page.waitForTimeout(1800);
  const current = await progress();
  expect(current).toBeGreaterThan(.15);
  expect(current).toBeLessThan(.35);
  await page.locator(".gallery-theme-progress button").nth(2).click();
  const forward = await progress();
  expect(forward).toBeGreaterThan(current);
  await page.waitForTimeout(350);
  expect(await progress()).toBeGreaterThan(forward);
  await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("行动", { timeout: 10000 });
  await page.locator(".gallery-theme-progress button").nth(0).click();
  const reverse = await progress();
  await page.waitForTimeout(350);
  expect(await progress()).toBeLessThan(reverse);
});

test("works navigation opens the complete index while galleries remain the default", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/themes/circumstances`, { waitUntil: "networkidle" });
  await expect(page.locator(".view-toggle")).toHaveCount(0);
  await expect(page.locator(".rope-experience")).toBeVisible();
  await page.locator(".header-nav").getByRole("link", { name: "作品", exact: true }).click();
  await expect(page).toHaveURL(/\/works$/);
  await expect(page.locator(".artwork-grid .artwork-card")).toHaveCount(35);
  await expect(page.locator(".header-themes-menu")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".mobile-work-link")).toBeVisible();
  await expect(page.locator(".view-toggle")).toHaveCount(0);
});

test("message wall is clearly a prototype with pause and mobile form feedback", async ({ page }) => {
  await page.goto(`${base}/messages`, { waitUntil: "networkidle" });
  await expect(page.locator(".message-note")).toHaveCount(18);
  await expect(page.locator(".message-demo-note")).toContainText("示例留言");
  await page.getByRole("button", { name: "暂停阅读" }).click();
  await expect(page.locator(".message-stream")).toHaveClass(/paused/);
  await page.locator("#message-content").fill("谢谢你让我看见这些创作。");
  await page.getByRole("button", { name: "发送留言" }).click();
  await expect(page.locator(".message-confirmation")).toContainText("尚未公开或上传");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".mobile-header-links")).toBeVisible();
  const size = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
  expect(size.content).toBeLessThanOrEqual(size.viewport + 1);
});

test("list fallback exposes every work and deep links work", async ({ page }) => {
  await page.goto(`${base}/works`, { waitUntil: "networkidle" });
  await expect(page.locator(".artwork-grid .artwork-card")).toHaveCount(35);
  await page.goto(`${base}/works/actions-08`);
  await expect(page.locator(".detail-story h1")).toHaveText("我还有一个世界比分数有趣");
  await expect(page.locator(".detail-artist")).toContainText("刘梓端");
  await expect(page.locator(".detail-reading").first()).toContainText("作品说明");
});

test("artwork likes and comments are explicit local-only and persist on this device", async ({ page }) => {
  await page.goto(`${base}/works/circumstances-08`, { waitUntil: "networkidle" });
  await expect(page.locator(".detail-response")).toContainText("仅保存在此设备");
  await page.getByRole("button", { name: "点赞", exact: false }).click();
  await expect(page.getByRole("button", { name: "点赞", exact: false })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "评论", exact: false }).click();
  await page.locator(".detail-comment-form textarea").fill("这幅作品让我想停下来多看一会儿。");
  await page.getByRole("button", { name: "提交评论" }).click();
  await expect(page.locator(".detail-comment")).toContainText("这幅作品让我想停下来多看一会儿。");
  await expect(page.locator(".detail-comment-sent")).toContainText("仅你在此设备可见");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("button", { name: "点赞", exact: false })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".detail-comment")).toHaveCount(1);
  await page.locator(".detail-comment-form").count();
  await expect(page.locator(".detail-back")).toBeVisible();
  const back = await page.locator(".detail-back").boundingBox();
  expect(back && back.x < 100 && back.y < 160).toBeTruthy();
});

test("reduced motion defaults to accessible works index", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/works$/);
  await expect(page.locator(".gallery-experience")).toHaveCount(0);
  await expect(page.locator(".artwork-grid .artwork-card")).toHaveCount(35);
});
