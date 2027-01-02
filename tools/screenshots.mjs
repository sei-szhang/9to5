/**
 * Retakes the pictures of the game listed in tools/pictures.mjs: drives dist/9to5.html with the
 * bundled tutorial worlds. The manual and Help! pictures are small WebP files in
 * docs/manual/screenshots/, built into 9to5.html; the in-game help's, named `help-…`, are in
 * src/game/help-shots/; the style guide's, named `ui/…`, are JPEG files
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
const HELP_OUT = join(ROOT, "src/game/help-shots");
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
  // The in-game help's pictures live with its code; the rest are the manual's too.
  const help = name.startsWith("help-");
  const path = help
    ? join(HELP_OUT, `${name.slice("help-".length)}.webp`)
    : join(OUT, `${name}.webp`);
  writeFileSync(path, bytes);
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

/** Numbered labels over the parts of the screen, in the order the text lists them. */
async function mark(page, spots) {
  const points = [];
  for (const { at, label, dx = 0, dy = 0 } of spots) {
    const box = await page.locator(at).first().boundingBox();
    if (!box) throw new Error(`no ${at} on screen`);
    points.push([box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, label]);
  }
  await page.evaluate((points) => {
    points.forEach(([x, y, label], i) => {
      const tag = globalThis.document.createElement("div");
      tag.className = "shot-mark";
      tag.textContent = `${i + 1}  ${label}`;
      tag.style.cssText = `position:fixed;left:${x}px;top:${y}px;transform:translate(-50%,-50%);
        padding:0 10px;height:30px;border-radius:15px;background:#d32f2f;color:#fff;
        border:2px solid #fff;z-index:99999;white-space:pre;
        font:700 17px/26px Arial,sans-serif;box-shadow:0 1px 4px #0008`;
      globalThis.document.body.append(tag);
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

/** Opens a list on its Tutorial filter and follows a row's link for the Full World Test. */
async function fromList(page, hash, action) {
  await page.goto(`${PAGE_URL}#/${hash}`);
  await page.getByRole("button", { name: "Tutorial", exact: true }).click();
  await page
    .locator("tr", { hasText: "Full World Test" })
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
  await page.getByRole("button", { name: "Tutorial", exact: true }).click();
  await ui(page, "ui/play-lobby");
  await fromList(page, "play", "Play");
  await page.getByRole("dialog", { name: "Full World Test" }).waitFor();
  await ui(page, "ui/scenario-popup");
  await esc(page);
  await page.goto(`${PAGE_URL}#/plans`);
  await page.getByRole("button", { name: "Tutorial", exact: true }).click();
  await ui(page, "ui/world-inspector");
  await fromList(page, "plans", "Inspect");
  await page.getByRole("tab", { name: "Manifest" }).click();
  await page.getByRole("tab", { name: "NPCs" }).click();
  await ui(page, "ui/world-editor");
  await page.context().close();

  page = await open({ width: 1280, height: 720 });
  await start(page, "Full World Test", "Alice");
  await ui(page, "ui/play-hud");
  await page.context().close();

  page = await open(desk);
  await start(page, "Full World Test", "Alice");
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
  await start(page, "Full World Test", "Alice");
  await ui(page, "ui/phone-hud");
  await page.context().close();
}

/** Starts a test world from the Play list and closes the welcome popup. */
async function start(page, world, character) {
  await page.goto("about:blank");
  await page.goto(`${PAGE_URL}#/play`);
  await page.getByRole("button", { name: "Tutorial", exact: true }).click();
  await page.locator("tr", { hasText: world }).first().getByRole("link", { name: "Play" }).click();
  const picker = page.getByRole("dialog", { name: world });
  await picker.locator("label", { hasText: character }).first().click();
  const first = picker.getByRole("radio").and(picker.locator('[name="scenario"]')).first();
  await first.check();
  await picker.getByRole("button", { name: `Start as ${character}` }).click();
  await page.locator("canvas").first().waitFor();
  const intro = page.getByRole("dialog", { name: "Welcome" });
  await intro.getByRole("button", { name: /^Start/ }).click();
  await intro.waitFor({ state: "detached" });
  const controls = page.getByRole("dialog", { name: "Basic controls" });
  if ((await controls.count()) > 0) {
    // No help dialog may stand in front of a picture.
    await controls.getByText("Show in-game help").click();
    await controls.click({ position: { x: 5, y: 5 } });
  }
  await page.waitForTimeout(1500);
}

/** A ring round the part of a picture that it is about. */
const ring = (target) =>
  target.evaluate((el) => {
    el.style.outline = "3px solid #d32f2f";
    el.style.outlineOffset = "2px";
    el.style.borderRadius = "4px";
  });
const unring = (target) => target.evaluate((el) => (el.style.outline = "none"));

/**
 * The pictures of the in-game help dialogs (SCR-2480): close crops of the parts of the screen that
 * each first changes. The scores are filled in by hand, as a fresh run has none.
 */
async function helpShots() {
  // Drawn at twice the size, so that a small part stays sharp.
  const page = await open(undefined, { deviceScaleFactor: 2 });
  // With a margin, so that a ring round an edge is whole.
  const crop = async (name, target, width) => {
    const box = await target.boundingBox();
    const clip = { x: box.x - 7, y: box.y - 7, width: box.width + 14, height: box.height + 14 };
    await shot(page, name, { clip, width });
  };
  await start(page, "Full World Test", "Alice");
  const chat = page.getByRole("region", { name: "Chat window" });
  await chat.getByRole("button", { name: "Close chat window" }).click();
  const main = page.locator(".characterhud__main");
  const scores = [
    ["help-ep", page.getByTestId("hud-ep"), "8"],
    ["help-pp", page.getByTestId("hud-pp"), "12"],
  ];
  for (const [name, value, sample] of scores) {
    await value.evaluate((el, text) => (el.textContent = text), sample);
    const part = value.locator("..");
    await ring(part);
    await crop(name, main, 480);
    await unring(part);
  }
  const reputation = main.locator(".statbar").first();
  await ring(reputation);
  await crop("help-reputation", main, 480);
  await unring(reputation);
  await crop("help-social", page.getByTestId("social-hud"), 480);

  // A task taken from a person, so that the list under the character names it.
  await talkTo(page, "mira-at-office");
  await page
    .getByTestId("dock")
    .getByRole("button", { name: /Accept$/ })
    .click();
  await page.waitForTimeout(1000);
  for (let i = 0; i < 3 && (await page.getByTestId("dock").count()) > 0; i += 1) await esc(page);
  const tracker = page.locator(".tracker");
  const task = tracker.locator(".tracker__task").first();
  await task.waitFor();
  await ring(task);
  await crop("help-task", tracker, 480);
  await unring(task);
  const goal = tracker.locator(".objbar").first();
  await goal.evaluate((el) => {
    el.classList.add("is-met");
    const numbers = el.querySelector(".objbar__numbers");
    numbers.textContent = "✓ 1 / 1";
    el.querySelector(".objbar__fill").style.width = "100%";
  });
  await ring(goal);
  await crop("help-objective", goal, 480);

  await page.keyboard.press("KeyH");
  const sheet = page.getByRole("dialog", { name: "Character sheet" });
  await sheet.getByRole("tab", { name: "Collectibles" }).click();
  const set = sheet.getByTestId("collection").first();
  await shot(page, "help-collectible", { of: set, height: 190, width: 640 });
  await page.context().close();
}

/** Walks up to an NPC and opens their dialog. */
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

const esc = async (page) => {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
};

try {
  // Menu, start popup and the Full World Test.
  let page = await open();
  await page.goto(`${PAGE_URL}#/play`);
  await page.getByRole("button", { name: "Tutorial", exact: true }).click();
  await page
    .locator("tr", { hasText: "Full World Test" })
    .first()
    .getByRole("link", { name: "Play" })
    .click();
  const picker = page.getByRole("dialog", { name: "Full World Test" });
  await picker.getByRole("radio", { name: /Analyst/ }).check();
  await picker.locator("label", { hasText: "Joy" }).click();
  await shot(page, "start-popup", { of: picker, width: 800 });

  await start(page, "Full World Test", "Alice");
  const chat = page.getByRole("region", { name: "Chat window" });
  await chat.getByRole("button", { name: "Close chat window" }).click();
  await shot(page, "marks", { clip: { x: 512, y: 240, width: 420, height: 280 }, width: 420 });
  await page.keyboard.press("Enter");
  // Pinned, or the window fades before a slow machine takes the picture.
  await chat.getByRole("button", { name: "Pin chat window" }).click();
  await chat.getByLabel("Chat message").fill("Good morning!");
  await chat.getByLabel("Chat message").press("Enter");
  await page.evaluate(() => globalThis.document.activeElement?.blur());
  await page.waitForTimeout(3000);
  if (wanted("screen")) {
    await mark(page, [
      { at: '[data-testid="character-button"]', label: "You", dx: 30, dy: 52 },
      { at: '[data-testid="social-hud"]', label: "Scores", dx: 120 },
      { at: ".tracker", label: "Goals and tasks", dx: 140 },
      { at: ".play__minimap", label: "Map and camera", dx: -110 },
      { at: '[aria-label="Chat window"]', label: "Chat and notices", dx: 190 },
      { at: 'button:text-is("Menu")', label: "Menu", dx: 32, dy: -34 },
      { at: ".play__clock", label: "Day and time", dx: 40 },
    ]);
    await shot(page, "screen");
    await unmark(page);
  }
  await chat.getByRole("button", { name: "Close chat window" }).click();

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
  const dialog = page.getByTestId("dock");
  // Let the line finish appearing and the notices leave.
  await page.waitForTimeout(8000);
  await shot(page, "npc", { of: dialog, width: 700 });
  await esc(page);
  await page.context().close();

  // An object that offers a game, then the game itself.
  page = await open();
  await start(page, "Tutorial: Minigames", "Alice");
  const object = await page.evaluate(() => globalThis.__nineToFiveE2E.pickup("obj-copier-jam"));
  await page.evaluate((p) => globalThis.__nineToFiveE2E.walkTo(p), object.approach);
  await page.waitForFunction((a) => {
    const p = globalThis.__nineToFiveE2E.playerPos();
    return Math.hypot(p[0] - a[0], p[1] - a[1]) < 0.5;
  }, object.approach);
  await page.waitForTimeout(2500);
  const near = await page.evaluate(() => globalThis.__nineToFiveE2E.pickup("obj-copier-jam"));
  await page.mouse.click(near.screen[0], near.screen[1]);
  const play = page.getByTestId("object-play");
  await play.waitFor();
  // Let the line finish appearing and the notices leave.
  await page.waitForTimeout(8000);
  await shot(page, "object", {
    of: page.getByTestId("dock"),
    width: 600,
  });
  await play.click();
  await page.locator(".mg").first().waitFor();
  await page.getByTestId("game-start").click();
  await shot(page, "minigame", { of: page.locator(".computer__screen--task"), width: 700 });
  await page.context().close();

  if (only.size === 0 || [...only].some((n) => n.startsWith("help-"))) await helpShots();
  if (only.size === 0 || [...only].some((n) => n.startsWith("ui/"))) await styleGuide();
} finally {
  await browser.close();
}
