/**
 * Retakes the pictures of the game listed in tools/pictures.mjs: drives dist/9to5.html with the
 * bundled test scenarios. The manual and Help! pictures are small WebP files in
 * docs/manual/screenshots/, built into 9to5.html; the style guide's, named `ui/…`, are JPEG files
 * in docs/spec/ui/. Run `npm run build && npm run screenshots && npm run build`
 * after a screen changes. Usage: npm run screenshots [name ...] (all pictures when none is named).
 * Env: CHROME_PATH overrides the browser.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, devices } from "playwright-core";

const ROOT = resolve(import.meta.dirname, "..");
const PAGE_URL = pathToFileURL(join(ROOT, "dist/9to5.html")).href;
const OUT = join(ROOT, "docs/manual/screenshots");
const UI_OUT = join(ROOT, "docs/spec/ui");
const TIMEOUT = 60_000;
const QUALITY = 0.72;
const only = new Set(process.argv.slice(2));

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--no-sandbox",
  ],
});
const encoder = await browser.newPage();

/** Saves a PNG as WebP, no wider than `width` pixels. */
async function save(name, png, width) {
  const url = await encoder.evaluate(
    async ({ data, width, quality }) => {
      const image = new globalThis.Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const scale = Math.min(1, width / image.width);
      const canvas = globalThis.document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", quality);
    },
    { data: png.toString("base64"), width, quality: QUALITY },
  );
  const bytes = Buffer.from(url.split(",")[1], "base64");
  writeFileSync(join(OUT, `${name}.webp`), bytes);
  console.log(`${name}.webp ${String(Math.round(bytes.length / 1024))} kB`);
}

const wanted = (name) => only.size === 0 || only.has(name);

/** A picture of the page, or of one element of it. */
async function shot(page, name, { of, clip, height, width = 900 } = {}) {
  if (!wanted(name)) return;
  await page.waitForTimeout(600);
  // `height` keeps only the top of an element, where a window is mostly empty below.
  if (of && height) {
    const box = await of.boundingBox();
    clip = { ...box, height: Math.min(box.height, height) };
    of = undefined;
  }
  const png = of ? await of.screenshot() : await page.screenshot(clip ? { clip } : {});
  await save(name, png, width);
}

/** Numbered circles over the parts of the screen, in the order the text lists them. */
async function mark(page, spots) {
  const points = [];
  for (const { at, dx = 0, dy = 0 } of spots) {
    const box = await page.locator(at).first().boundingBox();
    if (!box) throw new Error(`no ${at} on screen`);
    points.push([box.x + box.width / 2 + dx, box.y + box.height / 2 + dy]);
  }
  await page.evaluate((points) => {
    points.forEach(([x, y], i) => {
      const dot = globalThis.document.createElement("div");
      dot.className = "shot-mark";
      dot.textContent = String(i + 1);
      dot.style.cssText = `position:fixed;left:${x - 15}px;top:${y - 15}px;width:30px;height:30px;
        border-radius:50%;background:#d32f2f;color:#fff;border:2px solid #fff;z-index:99999;
        font:700 17px/30px Arial,sans-serif;text-align:center;box-shadow:0 1px 4px #0008`;
      globalThis.document.body.append(dot);
    });
  }, points);
}
const unmark = (page) =>
  page.evaluate(() => {
    for (const dot of globalThis.document.querySelectorAll(".shot-mark")) dot.remove();
  });

async function open(viewport = { width: 1100, height: 660 }, options = {}) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: "reduce",
    colorScheme: "light",
    ...options,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(TIMEOUT);
  await page.goto(PAGE_URL);
  // The welcome screen comes before the menu.
  await page.getByRole("button", { name: /to start$/ }).click();
  await page.getByRole("heading", { level: 1 }).waitFor();
  return page;
}

/** A picture of the whole window for the style guide. */
async function ui(page, name) {
  if (!wanted(name)) return;
  await page.waitForTimeout(800);
  const path = join(UI_OUT, `${name.slice("ui/".length)}.jpg`);
  await page.screenshot({ path, type: "jpeg", quality: 80 });
  console.log(`${name}.jpg`);
}

/** Opens a list on its Test filter and follows a row's link for the Full Scenario Test. */
async function fromList(page, hash, action) {
  await page.goto(`${PAGE_URL}#/${hash}`);
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await page
    .locator("tr", { hasText: "Full Scenario Test" })
    .first()
    .getByRole("link", { name: action })
    .click();
}

/** The pictures of the UI style guide (doc 09). */
async function styleGuide() {
  const desk = { width: 1100, height: 619 };
  let page = await open(desk);
  await ui(page, "ui/main-menu");
  await page.goto(`${PAGE_URL}#/play`);
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await ui(page, "ui/play-lobby");
  await fromList(page, "play", "Play");
  await page.getByRole("dialog", { name: "Full Scenario Test" }).waitFor();
  await ui(page, "ui/variant-popup");
  await esc(page);
  await page.goto(`${PAGE_URL}#/plans`);
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await ui(page, "ui/scenario-inspector");
  await fromList(page, "plans", "Inspect");
  await page.getByRole("tab", { name: "Manifest" }).click();
  await page.getByRole("tab", { name: "Coworkers" }).click();
  await ui(page, "ui/scenario-editor");
  await page.context().close();

  page = await open({ width: 1280, height: 720 });
  await start(page, "Full Scenario Test", "Alice");
  await ui(page, "ui/play-hud");
  await page.context().close();

  page = await open(desk);
  await start(page, "Full Scenario Test", "Alice");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await ui(page, "ui/start-menu");
  await esc(page);
  await page.keyboard.press("KeyH");
  await page.getByRole("dialog", { name: "Character sheet" }).waitFor();
  await ui(page, "ui/character-sheet");
  await esc(page);
  await page.keyboard.press("KeyM");
  await page.getByRole("dialog", { name: "Building map" }).waitFor();
  await ui(page, "ui/full-map");
  await page.context().close();

  const { viewport, userAgent, isMobile, hasTouch } = devices["iPhone 13"];
  page = await open(viewport, { userAgent, isMobile, hasTouch, deviceScaleFactor: 1 });
  await start(page, "Full Scenario Test", "Alice");
  await ui(page, "ui/phone-hud");
  await page.context().close();
}

/** Starts a test scenario from the Play list and closes the welcome popup. */
async function start(page, scenario, avatar) {
  await page.goto("about:blank");
  await page.goto(`${PAGE_URL}#/play`);
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await page
    .locator("tr", { hasText: scenario })
    .first()
    .getByRole("link", { name: "Play" })
    .click();
  const picker = page.getByRole("dialog", { name: scenario });
  await picker.locator("label", { hasText: avatar }).first().click();
  const first = picker.getByRole("radio").and(picker.locator('[name="variant"]')).first();
  await first.check();
  await picker.getByRole("button", { name: `Start as ${avatar}` }).click();
  await page.locator("canvas").first().waitFor();
  const intro = page.getByRole("dialog", { name: "Welcome" });
  await intro.getByRole("button", { name: /^Start/ }).click();
  await intro.waitFor({ state: "detached" });
  await page.waitForTimeout(1500);
}

/** Walks up to a coworker and opens their dialog. */
async function talkTo(page, id) {
  const spot = await page.evaluate(
    (id) => globalThis.__nineToFiveE2E.spots().find((s) => s.id === id),
    id,
  );
  await page.evaluate((s) => globalThis.__nineToFiveE2E.walkTo(s.approach), spot);
  await page.waitForFunction((s) => {
    const p = globalThis.__nineToFiveE2E.playerPos();
    return Math.hypot(p[0] - s.approach[0], p[1] - s.approach[1]) < 0.5;
  }, spot);
  await page.waitForTimeout(1500);
  const at = await page.evaluate((id) => globalThis.__nineToFiveE2E.spotScreen(id), id);
  await page.mouse.click(at[0], at[1]);
  await page.getByTestId("person-header").waitFor();
}

async function computer(page) {
  const at = await page.evaluate(() => globalThis.__nineToFiveE2E.stationScreen());
  await page.mouse.click(at[0], at[1]);
  const dialog = page.getByRole("dialog", { name: "Computer" });
  await dialog.waitFor();
  return dialog;
}

const esc = async (page) => {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
};

try {
  // Menu, start popup and the Full Scenario Test.
  let page = await open();
  await shot(page, "main-menu", { width: 700 });
  await page.goto(`${PAGE_URL}#/play`);
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await page
    .locator("tr", { hasText: "Full Scenario Test" })
    .first()
    .getByRole("link", { name: "Play" })
    .click();
  const picker = page.getByRole("dialog", { name: "Full Scenario Test" });
  await picker.getByRole("radio", { name: /Analyst/ }).check();
  await picker.locator("label", { hasText: "Joy" }).click();
  await shot(page, "start-popup", { of: picker, width: 800 });

  await start(page, "Full Scenario Test", "Alice");
  const chat = page.getByRole("region", { name: "Chat window" });
  await chat.getByRole("button", { name: "Close chat window" }).click();
  await shot(page, "marks", { clip: { x: 450, y: 210, width: 420, height: 280 }, width: 420 });
  await page.keyboard.press("Enter");
  await chat.getByLabel("Chat message").fill("Good morning!");
  await page.keyboard.press("Enter");
  await page.evaluate(() => globalThis.document.activeElement?.blur());
  await page.waitForTimeout(3000);
  if (wanted("screen")) {
    await mark(page, [
      { at: '[data-testid="avatar-button"]', dx: 30, dy: 30 },
      { at: '[data-testid="social-hud"]', dx: 120 },
      { at: ".tracker", dx: 140 },
      { at: ".play__minimap", dx: -110 },
      { at: '[aria-label="Chat window"]', dx: 190 },
      { at: 'button:text-is("Menu")', dx: -20, dy: -18 },
      { at: ".play__clock", dx: 135 },
    ]);
    await shot(page, "screen");
    await unmark(page);
  }
  await chat.getByRole("button", { name: "Close chat window" }).click();

  const desk = await computer(page);
  await shot(page, "computer", { of: desk.locator(".computer__screen"), width: 700 });
  await esc(page);

  await page.locator(".play__minimap").click();
  const map = page.getByRole("dialog", { name: "Building map" });
  await map.waitFor();
  const stairs = await (
    await page.waitForFunction(() => {
      const link = globalThis.__nineToFiveE2E.links().find((l) => l.kind === "stairs");
      return link && globalThis.__nineToFiveMap?.(link.position);
    })
  ).jsonValue();
  await page.mouse.click(stairs[0], stairs[1]);
  await map.getByRole("button", { name: "Go to Floor 2" }).waitFor();
  await shot(page, "map", { width: 800 });
  await map
    .getByRole("button", { name: /^Close/ })
    .first()
    .click();

  await talkTo(page, "devon-at-office");
  const dialog = page.locator(".computer__screen--person");
  await shot(page, "coworker", { of: dialog, width: 700 });
  await esc(page);
  await page.getByTestId("avatar-button").click();
  const sheet = page.getByRole("dialog", { name: "Character sheet" });
  await sheet.getByRole("tab", { name: "Identity" }).click();
  await shot(page, "character-sheet", { of: page.locator(".charsheet"), width: 600 });
  await page.context().close();

  // The People directory, beside coworkers already seen, so their types show.
  page = await open();
  await start(page, "Test: Social capital", "Alice");
  await page.keyboard.press("KeyP");
  const people = page.getByRole("dialog", { name: "People" });
  await shot(page, "people", { of: people.locator(".computer__screen"), height: 420, width: 700 });
  await page.context().close();

  // Tasks and a minigame.
  page = await open();
  await start(page, "Test: Minigames", "Alice");
  let pc = await computer(page);
  await pc.getByRole("button", { name: /Inbox/ }).click();
  await pc.getByText(/games/i).first().click();
  const plays = pc.getByRole("button", { name: "Play", exact: true });
  await plays.nth(2).click();
  await page.locator(".mg").first().waitFor();
  // The "New mail" notice would cover the game: wait for it to go.
  await page.getByText(/^New mail:/).waitFor({ state: "hidden" });
  await page.getByRole("button", { name: /^Start \(/ }).click();
  await shot(page, "minigame", { of: page.locator(".computer__screen--task"), width: 700 });
  await esc(page);
  await esc(page);
  await esc(page);
  await page.keyboard.press("KeyT");
  const tasks = page.getByRole("dialog", { name: "Tasks" });
  await shot(page, "tasks", { of: tasks.locator(".computer__screen"), height: 300, width: 800 });
  await page.context().close();

  // Calendar.
  page = await open();
  await start(page, "Test: Meetings", "Alice");
  await page.waitForTimeout(8000);
  pc = await computer(page);
  await pc.getByRole("button", { name: /Inbox/ }).click();
  for (const mail of await pc.locator(".ww-inbox__item").all()) {
    await mail.click();
    const accept = pc.locator(".ww-inbox__body").getByRole("button", { name: "Accept" });
    if (await accept.count()) await accept.first().click();
  }
  await esc(page);
  await esc(page);
  await page.keyboard.press("KeyC");
  const calendar = page.getByRole("dialog", { name: "Calendar" });
  await calendar.getByText(/No meetings on your calendar/).waitFor({ state: "hidden" });
  await shot(page, "calendar", {
    of: calendar.locator(".computer__screen"),
    height: 420,
    width: 800,
  });
  await page.context().close();

  // An object that offers a game.
  page = await open();
  await start(page, "Test: Object games", "Alice");
  const object = await page.evaluate(() => globalThis.__nineToFiveE2E.pickup("obj-copier-jam"));
  await page.evaluate((p) => globalThis.__nineToFiveE2E.walkTo(p), object.approach);
  await page.waitForFunction((a) => {
    const p = globalThis.__nineToFiveE2E.playerPos();
    return Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.5;
  }, object.approach);
  await page.waitForTimeout(2500);
  const near = await page.evaluate(() => globalThis.__nineToFiveE2E.pickup("obj-copier-jam"));
  await page.mouse.click(near.screen[0], near.screen[1]);
  const play = page.getByRole("button", { name: /^Play \(/ });
  await play.waitFor();
  await shot(page, "object", {
    of: page.locator(".computer__screen").last(),
    height: 240,
    width: 600,
  });
  await page.context().close();

  // The Scenario Editor.
  page = await open();
  await page.goto(`${PAGE_URL}#/plans`);
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await page
    .locator("tr", { hasText: "Full Scenario Test" })
    .first()
    .getByRole("link", { name: "Inspect" })
    .click();
  await page.getByRole("tab", { name: "Manifest" }).click();
  await page.getByRole("tab", { name: "Coworkers" }).click();
  await shot(page, "editor", { width: 800 });
  await page.context().close();

  if (only.size === 0 || [...only].some((n) => n.startsWith("ui/"))) await styleGuide();
} finally {
  await browser.close();
}
