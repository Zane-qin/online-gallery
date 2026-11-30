import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const out = "docs/research/shutabug-live";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: out, size: { width: 1440, height: 900 } } });
const page = await context.newPage();
page.on("response", async (response) => {
  const url = response.url();
  if (!url.includes("/_next/static/") || !url.endsWith(".js")) return;
  try {
    const body = await response.text();
    if (body.includes("You are walking past") || body.includes("Rotunda") || body.includes("wallRadius") || body.includes("LineScene") || body.includes("sway") || body.includes("stir")) {
      await writeFile(`${out}/scene-${url.split("/").pop()}`, body);
      console.log("Scene module", url);
    }
  } catch {}
});

async function snapshot(name) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1600);
  const data = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const vars = ["--bg", "--ink", "--dim", "--line", "--edge", "--bar-h", "--font-display", "--font-body", "--font-mono", "--fs-chrome", "--fs-h1", "--fs-h2", "--lift", "--fall", "--rebound"].reduce((all, key) => ({ ...all, [key]: root.getPropertyValue(key) }), {});
    const nodes = [...document.querySelectorAll("header, main > *, main h1, main h2, main p, main img, main canvas, [class*='rotunda'], [class*='room'], [class*='line'], [class*='caption'], [class*='hint'], [class*='pdp'], [class*='product'], [class*='print']")].slice(0, 180).map((el) => {
      const rect = el.getBoundingClientRect();
      const css = getComputedStyle(el);
      return { tag: el.tagName, class: el.className, text: el.textContent?.trim().slice(0, 250), rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, style: { position: css.position, display: css.display, fontFamily: css.fontFamily, fontSize: css.fontSize, lineHeight: css.lineHeight, letterSpacing: css.letterSpacing, color: css.color, background: css.background, padding: css.padding, margin: css.margin, gap: css.gap, objectFit: css.objectFit, transform: css.transform } };
    });
    return { url: location.href, title: document.title, vars, nodes, body: document.body.innerText, images: [...document.images].map((img) => ({ src: img.currentSrc, width: img.naturalWidth, height: img.naturalHeight, alt: img.alt })), fonts: [...document.fonts].map((font) => ({ family: font.family, status: font.status })), html: document.querySelector("main")?.outerHTML };
  });
  await writeFile(`${out}/${name}.json`, JSON.stringify(data, null, 2));
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: false, timeout: 90000, animations: "disabled" });
}

await page.goto("https://shutabug.com/", { waitUntil: "networkidle", timeout: 90000 });
await snapshot("home-desktop-initial");
await page.mouse.move(800, 420);
await page.mouse.wheel(0, 1000);
await page.waitForTimeout(2000);
await snapshot("home-desktop-after-wheel");
await page.mouse.move(700, 360);
await page.mouse.down();
for (let x = 700; x <= 1060; x += 40) { await page.mouse.move(x, 360, { steps: 2 }); await page.waitForTimeout(40); }
await page.mouse.up();
await page.waitForTimeout(1200);
await snapshot("home-desktop-after-drag");

await page.goto("https://shutabug.com/shop/prints?collection=its-2008-and-youre-watching-mtv", { waitUntil: "networkidle", timeout: 90000 });
await snapshot("collection-desktop-initial");
await page.mouse.move(750, 420);
await page.mouse.wheel(0, 700);
await page.waitForTimeout(1500);
await snapshot("collection-desktop-after-wheel");
await page.getByRole("button", { name: "Read more +" }).click();
await snapshot("collection-desktop-expanded");
await page.getByRole("button", { name: "List", exact: true }).click();
await page.waitForTimeout(800);
await snapshot("collection-desktop-list");
await page.getByRole("button", { name: "Gallery", exact: true }).click();
await page.waitForTimeout(800);
await page.goto("https://shutabug.com/shop/prints/its-2008-and-youre-watching-mtv/paperplanes", { waitUntil: "networkidle", timeout: 90000 });
await snapshot("paperplanes-desktop-initial");
await page.mouse.wheel(0, 750);
await page.waitForTimeout(1000);
await snapshot("paperplanes-desktop-scrolled");
await page.getByRole("button", { name: "Read more +" }).click();
await snapshot("paperplanes-desktop-expanded");
await page.setViewportSize({ width: 390, height: 844 });
await page.evaluate(() => window.scrollTo(0, 0));
await snapshot("paperplanes-mobile-initial");
await page.mouse.wheel(0, 600);
await page.waitForTimeout(900);
await snapshot("paperplanes-mobile-scrolled");
await context.close();
await browser.close();
console.log("Saved continuous source interactions and rendered DOM evidence to", out);
