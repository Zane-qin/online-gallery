import { test, expect } from "@playwright/test";

const base = "http://127.0.0.1:3000";

test("invalid URLs return not found and WebGL fallback is complete", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await page.goto(`${base}/works/not-found`))?.status()).toBe(404);
  expect((await page.goto(`${base}/themes/not-found`))?.status()).toBe(404);
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/works$/);
  await expect(page.locator(".works-page")).toBeVisible();
  await expect(page.locator(".artwork-grid .artwork-card")).toHaveCount(35);
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("compact landscape reserves enough room below artwork", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(`${base}/themes/circumstances`, { waitUntil: "networkidle" });
  await expect(page.locator(".rope-experience")).toHaveAttribute("data-scene-ready", "true");
  await page.waitForTimeout(1800);
  const readMore = await page.locator(".read-more").boundingBox();
  const caption = await page.locator(".rope-caption").boundingBox();
  expect(readMore && caption && readMore.y + readMore.height < caption.y).toBeTruthy();
  await page.screenshot({ path: "docs/audit/landscape-verified.png" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("source state separates gallery and collection return paths", async ({ page }) => {
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    sessionStorage.setItem("mini-goose:gallery-return", JSON.stringify({ position: 2, theme: "circumstances" }));
    sessionStorage.setItem("mini-goose:gallery-origin", "1");
  });
  await page.getByRole("link", { name: "进入这个主题" }).click();
  await expect(page).toHaveURL(/\/themes\/circumstances/);
  await page.locator(".rope-caption a").click();
  await expect(page).toHaveURL(/\/works\/circumstances-01/);
  await expect(page.locator(".detail-back")).toContainText("返回处境主题");
  await page.locator(".detail-back").click();
  await expect(page).toHaveURL(/\/themes\/circumstances/);
  await expect(page.locator(".rope-caption h2")).toHaveText("低电量 · 水滴 · LiFePO4");
});

test("collection return restores exact fractional scroll and expanded state", async ({ page }) => {
  await page.goto(`${base}/themes/connections`, { waitUntil: "networkidle" });
  await expect(page.locator(".rope-experience")).toHaveAttribute("data-scene-ready", "true");
  await page.waitForTimeout(1500);
  await page.mouse.move(720, 420);
  for (let index = 0; index < 6; index++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(160); }
  await page.getByRole("button", { name: "阅读更多 +" }).click();
  await page.waitForTimeout(700);
  await page.locator(".rope-caption a").click();
  await expect(page).toHaveURL(/\/works\/connections-/);
  const saved = await page.evaluate(() => Number(sessionStorage.getItem("mini-goose:scene:connections")));
  expect(saved).toBeGreaterThan(0);
  expect(saved % 1).not.toBe(0);
  await page.locator(".detail-back").click();
  await expect(page).toHaveURL(/\/themes\/connections/);
  await expect(page.getByRole("button", { name: "收起 −" })).toBeVisible();
  expect(await page.evaluate(() => Number(sessionStorage.getItem("mini-goose:scene:connections")))).toBe(saved);
});

test("gallery return restores focused artwork rather than initial panorama", async ({ page }) => {
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.mouse.click(960, 380);
  await expect(page.locator(".gallery-controls")).toContainText("再次点击作品");
  await page.waitForTimeout(2500);
  await page.mouse.click(720, 230);
  await expect(page).toHaveURL(/\/works\//);
  await expect(page.locator(".detail-back")).toContainText("返回展厅原位置");
  await page.locator(".detail-back").click();
  await expect(page.locator(".gallery-controls")).toContainText("再次点击作品", { timeout: 15000 });
});

test("normal home entry starts at circumstances while detail return restores resources", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("处境");
  await page.locator(".gallery-theme-progress button").nth(3).click();
  await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("资源", { timeout: 15000 });
  await page.waitForTimeout(5000);
  await page.mouse.click(960, 380);
  await page.waitForTimeout(1600);
  await page.mouse.click(720, 230);
  await expect(page).toHaveURL(/\/works\/resources-/);
  await page.locator(".detail-back").click();
  await expect(page).toHaveURL(/restore=gallery/);
  await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("资源", { timeout: 10000 });
  await page.locator(".brand").click();
  await expect(page.locator(".gallery-theme-progress button.active")).toHaveText("处境");
});

test("touch drag on artwork moves the collection without opening detail", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${base}/themes/connections`, { waitUntil: "networkidle" });
  await expect(page.locator(".rope-experience")).toHaveAttribute("data-scene-ready", "true");
  await page.waitForTimeout(1600);
  const before = await page.locator(".rope-caption h2").textContent();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 195, y: 430 }] });
  for (let x = 195; x >= 70; x -= 25) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: 430 }] });
    await page.waitForTimeout(45);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(1100);
  await expect(page.locator(".rope-caption h2")).not.toHaveText(before || "");
  await expect(page).toHaveURL(/\/themes\/connections$/);
  await context.close();
});

test("collection remains in gallery mode after returning from works index", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.goto(`${base}/works`, { waitUntil: "networkidle" });
  await expect(page.locator(".artwork-grid .artwork-card")).toHaveCount(35);
  await page.locator(".header-nav").getByRole("link", { name: "关于展览", exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator(".about-section-label")).toHaveText(["展览缘起", "主题与理念", "展览章节", "创作与共建", "项目支持与合作", "观展信息"]);
  await expect(page.locator(".about-page")).toContainText("为什么是蜂鸟");
  await expect(page.locator(".about-page")).toContainText("春蕾科技女孩");
  await expect(page.locator(".partner-item")).toHaveCount(6);
  await page.locator(".page-back").click();
  await expect(page).toHaveURL(/\/works$/);
  await expect(page.locator(".works-page")).toBeVisible();
  await page.locator(".page-back").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".gallery-experience")).toBeVisible();
  await expect(page.locator(".view-toggle")).toHaveCount(0);
  await expect(page.locator(".header-info")).toHaveCount(0);
});

test("malformed session state does not break collection", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => sessionStorage.setItem("mini-goose:gallery-return", "invalid-json"));
  await page.goto(`${base}/themes/circumstances`, { waitUntil: "networkidle" });
  await expect(page.locator(".rope-caption h2")).toBeVisible();
  expect(errors).toEqual([]);
});
