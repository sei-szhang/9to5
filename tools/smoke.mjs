// Browser smoke test: opens dist/9to5.html in headless Chromium, visits the lobby, Play, the Work
// Week Demo and the World Inspector, saves a screenshot of each to test-output/smoke/ and fails on
// any page error or console error. Then checks the phone layout (smoke-mobile.mjs). Usage: npm run smoke (after npm run build).
// Env: CHROME_PATH overrides the browser. The page is opened from file://, like a real download.
import { mkdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { smokeHelp } from "./smoke-help.mjs";
import { checkBottomCenter, smokeMobile } from "./smoke-mobile.mjs";
import { smokeSpeed } from "./smoke-speed.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const PAGE_URL = pathToFileURL(join(ROOT, "dist/9to5.html")).href;
const OUT = join(ROOT, "test-output/smoke");
const TIMEOUT = 30_000;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  // CI uses the runner's Google Chrome; elsewhere Playwright's own Chromium, or CHROME_PATH.
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : process.env.CI
      ? { channel: "chrome" }
      : {}),
  // No GPU on CI: WebGL runs on the software rasterizer.
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--no-sandbox",
  ],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

let step = "start";
// Called at the top of every step. A dialog still open from the step before is a bug in that step
// (or in the UI: a leftover overlay swallows the next key press, see #112), so it is reported with
// its name and closed with Esc, then the step starts clean instead of timing out 30 s later.
const begin = async (name) => {
  // Steps named "family: part" are one sequence; dialogs stay open between its parts.
  const family = (n) => n.split(":")[0];
  if (family(name) === family(step) && name.includes(":")) {
    step = name;
    return;
  }
  const open = await page
    .locator('[role="dialog"]:visible')
    .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? e.id ?? "(unnamed)"));
  const leftover = open.filter((n) => !CARRIED.has(`${step} > ${n}`));
  step = name;
  if (leftover.length === 0) return;
  errors.push(`leftover dialog before step "${name}": ${leftover.join(", ")}`);
  for (let i = 0; i < 3 && (await page.locator('[role="dialog"]:visible').count()) > 0; i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(150);
  }
};
// "previous step > dialog name" pairs that are meant to carry over into the next step.
const CARRIED = new Set(["full world test > Welcome", "click an NPC > Work talk: Devon Hale"]);
const shot = async (name) => {
  await page.screenshot({ path: join(OUT, `${name}.png`) });
  console.log(`ok  ${name}`);
};

try {
  await begin("menu");
  await page.goto(PAGE_URL);
  // The welcome screen comes first; a key press or a click goes on (SCR-1380).
  const welcome = page.getByRole("button", { name: /to start$/ });
  await welcome.waitFor({ timeout: TIMEOUT });
  await shot("0-welcome");
  await page.keyboard.press("Enter");
  await page.locator('a[href="#/play"]').first().waitFor({ timeout: TIMEOUT });
  await page.reload();
  await welcome.click();
  await page.locator('a[href="#/play"]').first().waitFor({ timeout: TIMEOUT });
  await shot("1-menu");

  await begin("menu settings");
  await page.locator('a[href="#/settings"]').first().click();
  // Display and Game are set from the main menu too, the style's Default among them (SCR-2431).
  await page.getByRole("tab", { name: "Game", exact: true }).waitFor({ timeout: TIMEOUT });
  await page.getByRole("tab", { name: "Display", exact: true }).click();
  await page
    .getByRole("radio", { name: "Default" })
    .waitFor({ state: "attached", timeout: TIMEOUT });
  if (!(await page.getByRole("radio", { name: "Default" }).isChecked()))
    throw new Error("the style does not start on Default");
  await shot("1b-menu-settings");
  await page.goBack();
  await page.locator('a[href="#/play"]').first().waitFor({ timeout: TIMEOUT });

  await begin("play lobby");
  await page.locator('a[href="#/play"]').first().click();
  // The easiest story world is marked, and each names its style (SCR-2361).
  await page.locator(".scn-badge--start").waitFor({ timeout: TIMEOUT });
  const first = await page.locator(".scn-table tbody tr").first().innerText();
  if (!first.includes("Start here!")) throw new Error(`the first world is not marked: ${first}`);
  await page.locator(".scn-style").first().waitFor({ timeout: TIMEOUT });
  // The list starts on Story; the worlds used here are test ones.
  await page.getByRole("button", { name: "Tutorial", exact: true }).click();
  await page.getByText("Full World Test").first().waitFor({ timeout: TIMEOUT });
  await shot("2-play-lobby");

  await begin("full world test");
  const row = page.locator("tr", { hasText: "Full World Test" }).first();
  // Play asks which character and scenario first (SCR-540, SCR-620).
  await row.getByRole("link", { name: "Play" }).click();
  const picker = page.getByRole("dialog", { name: "Full World Test" });
  // The character radios are visually hidden, so their labels are clicked.
  await picker.getByRole("radio", { name: /Coordinator/ }).check();
  await picker.locator("label", { hasText: "Joy" }).click();
  // The starting values are bars (SCR-790).
  await picker
    .getByTestId("scenario-start")
    .locator('[role="meter"][aria-label="Reputation"][aria-valuenow="39"]')
    .waitFor({ timeout: TIMEOUT });
  await picker.getByRole("radio", { name: /Analyst/ }).check();
  await picker.locator("label", { hasText: "Alice" }).click();
  await shot("2b-scenario-popup");
  await picker.getByRole("button", { name: "Start as Alice" }).click();
  await page.locator("canvas").first().waitFor({ timeout: TIMEOUT });
  // The 9to5 clock appears once the first HUD frame has been drawn.
  await page
    .getByText(/\b\d{1,2}:\d{2} (AM|PM)\b/)
    .first()
    .waitFor({ timeout: TIMEOUT });
  await begin("intro popup and help app");
  // A fresh run opens with the intro (item 7); the clock waits until it is closed.
  const intro = page.getByRole("dialog", { name: "Welcome" });
  await intro.waitFor({ timeout: TIMEOUT });
  await intro.getByText(/click the computer/i).waitFor({ timeout: TIMEOUT });
  // The popup opens on a loaded office, at 9:00 on the dot (SCR-1500).
  if ((await page.locator(".play__loading").count()) > 0)
    throw new Error("the intro popup opened while the office was still loading");
  if (!(await page.locator(".play__clock").innerText()).includes("9:00:00"))
    throw new Error("the clock does not read 9:00:00 behind the intro popup");
  await shot("3-intro");
  // The popup holds the game (SCR-860): no time passes, no window opens behind it, Enter does
  // nothing and Esc closes it.
  const clockAt = () => page.locator(".play__clock").innerText();
  const frozen = await clockAt();
  for (const key of ["Enter", "KeyR", "KeyT", "KeyH", "KeyG", "KeyM", "Tab"])
    await page.keyboard.press(key);
  await page.waitForTimeout(1500);
  if ((await clockAt()) !== frozen) throw new Error("the clock ran behind the intro popup");
  if ((await page.getByRole("dialog").count()) !== 1)
    throw new Error("a window opened behind the intro popup");
  await page.keyboard.press("Escape");
  await intro.waitFor({ state: "detached", timeout: TIMEOUT });
  // The basic controls come next; a click anywhere off the switch removes them. Help is turned off
  // here so that no help dialog stops the steps below: smoke-help.mjs checks those.
  const controls = page.getByRole("dialog", { name: "Basic controls" });
  await controls.waitFor({ timeout: TIMEOUT });
  await shot("3-controls");
  await controls.getByText("Show in-game help").click();
  await controls.click({ position: { x: 5, y: 5 } });
  await controls.waitFor({ state: "detached", timeout: TIMEOUT });
  await page.waitForTimeout(1500);
  await shot("3-full-world-test");
  // The time bar and the interact button stay bottom center as the window narrows (SCR-2580).
  await checkBottomCenter(page, "bottom center", errors);
  // The wall and floor pictures of the floor on screen are drawn (SCR-550).
  if ((await page.evaluate(() => globalThis.__nineToFiveE2E.pictureCount())) < 1)
    throw new Error("no pictures were drawn on the start floor");
  const station = await page.evaluate(() => globalThis.__nineToFiveE2E.stationScreen());
  if (!station) throw new Error("the start computer is not on screen");
  await page.mouse.click(station[0], station[1]);
  const computer = page.getByRole("dialog", { name: "Computer" });
  await computer.waitFor({ timeout: TIMEOUT });
  await computer.getByRole("button", { name: /Help!/ }).click();
  const helpTitle = computer.getByTestId("help-title");
  await helpTitle.getByText("Your goal").waitFor({ timeout: TIMEOUT });
  await shot("3-help-app");
  await computer.getByTestId("help-app").getByRole("button", { name: "Next", exact: true }).click();
  await helpTitle.getByText("The screen").waitFor({ timeout: TIMEOUT });
  await shot("3-help-screen");
  await computer.getByTestId("help-app").getByRole("button", { name: "Back" }).click();
  await helpTitle.getByText("Your goal").waitFor({ timeout: TIMEOUT });
  // Esc and × leave an app for the desktop, where the Menu's windows are apps too (SCR-1000).
  await page.keyboard.press("Escape");
  await computer.getByRole("button", { name: "Map", exact: true }).waitFor({ timeout: TIMEOUT });
  await computer.getByTestId("desktop-logo").waitFor({ timeout: TIMEOUT });
  await shot("3-desktop");
  const apps = {
    Map: "Building map",
    Me: "Character sheet",
    Tasks: "Tasks",
    Directory: "Directory",
  };
  for (const [name, dialog] of Object.entries({ ...apps, Calendar: "Calendar" })) {
    await computer.getByRole("button", { name, exact: true }).click();
    const win = page.getByRole("dialog", { name: dialog });
    await win.waitFor({ timeout: TIMEOUT });
    await shot(`3-app-${name.toLowerCase()}`);
    await win.getByRole("button", { name: "Close", exact: true }).click();
    await computer.waitFor({ timeout: TIMEOUT });
  }
  await page.keyboard.press("Escape");
  await computer.waitFor({ state: "detached", timeout: TIMEOUT });

  await begin("start menu");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("menuitem", { name: /^Settings/ }).waitFor({ timeout: TIMEOUT });
  await shot("3a-start-menu");
  await page.keyboard.press("Escape");
  await page.keyboard.press("KeyG");
  const settings = page.getByRole("dialog", { name: "Settings" });
  await settings.waitFor({ timeout: TIMEOUT });
  await settings.getByRole("tab", { name: "Log" }).click();
  await settings.getByLabel("Log lines").waitFor({ timeout: TIMEOUT });
  await shot("3b-log");
  for (const tab of ["LLM API", "Display", "Game", "Saves", "Controls"]) {
    await settings.getByRole("tab", { name: tab }).waitFor({ timeout: TIMEOUT });
  }
  await settings.getByRole("tab", { name: "Saves" }).click();
  await settings.getByRole("button", { name: /Start of the run/ }).waitFor({ timeout: TIMEOUT });
  await shot("3c-settings-saves");
  await settings.getByRole("tab", { name: "Game" }).click();
  await settings.getByRole("slider").waitFor({ timeout: TIMEOUT });
  await shot("3d-settings-game");
  step = "settings: order, fixed top, preview";
  const names = await settings.getByRole("tab").allInnerTexts();
  const want = "Saves,Controls,Display,UI,Audio,LLM API,Game,Log";
  if (names.join() !== want) throw new Error(`Settings tabs are ${names.join()}`);
  const tops = new Set();
  for (const name of names) {
    await settings.getByRole("tab", { name }).click();
    tops.add(Math.round((await settings.boundingBox()).y));
  }
  if (tops.size !== 1) throw new Error(`Settings top moves: ${[...tops].join()}`);
  await settings.getByRole("tab", { name: "Display" }).click();
  const stats = page.getByLabel("Performance overlay");
  await settings.getByText("Show performance stats").click();
  await stats.waitFor({ timeout: TIMEOUT });
  // Closing without saving goes back.
  await settings.getByRole("button", { name: "Close", exact: true }).click();
  await stats.waitFor({ state: "detached", timeout: TIMEOUT });
  await page.keyboard.press("KeyG");
  await page.keyboard.press("Escape");
  await settings.waitFor({ state: "detached", timeout: TIMEOUT });
  // The runner draws in software, where High's shadows take so long that walks time out: the rest
  // of the run is at Medium (the phone checks keep the default, High).
  await page.keyboard.press("KeyG");
  await settings.getByRole("tab", { name: "Display" }).click();
  await settings.getByText("Medium", { exact: true }).click();
  await settings.getByRole("button", { name: "Save settings" }).click();
  await settings.getByRole("button", { name: "Close", exact: true }).click();
  await settings.waitFor({ state: "detached", timeout: TIMEOUT });
  // With nothing open Esc opens the Menu and a second Esc closes it (D-103); it never opens Settings.
  await page.keyboard.press("Escape");
  const menuItem = page.getByRole("menuitem", { name: /^Settings/ });
  await menuItem.waitFor({ timeout: TIMEOUT });
  if (await settings.isVisible()) throw new Error("Esc opened Settings with nothing open");
  await page.keyboard.press("Escape");
  await menuItem.waitFor({ state: "detached", timeout: TIMEOUT });
  await begin("tasks keys: open");
  // T opens and closes the task list; Esc closes it too.
  const tasks = page.getByRole("dialog", { name: "Tasks" });
  await page.keyboard.press("KeyT");
  await tasks.waitFor({ timeout: TIMEOUT });
  await begin("tasks keys: T closes");
  await page.keyboard.press("KeyT");
  await tasks.waitFor({ state: "detached", timeout: TIMEOUT });
  await begin("tasks keys: Esc closes");
  await page.keyboard.press("KeyT");
  await tasks.waitFor({ timeout: TIMEOUT });
  await page.keyboard.press("Escape");
  await tasks.waitFor({ state: "detached", timeout: TIMEOUT });
  step = "calendar: C opens, week view, Esc closes";
  const calendar = page.getByRole("dialog", { name: "Calendar" });
  await page.keyboard.press("KeyC");
  await calendar.waitFor({ timeout: TIMEOUT });
  await calendar.getByRole("button", { name: "Week" }).click();
  await shot("calendar-week");
  await page.keyboard.press("Escape");
  await calendar.waitFor({ state: "detached", timeout: TIMEOUT });
  step = "directory: R opens, search, Esc closes";
  const people = page.getByRole("dialog", { name: "Directory" });
  await page.keyboard.press("KeyR");
  await people.waitFor({ timeout: TIMEOUT });
  await people.getByLabel("Search the directory").fill("priya");
  await shot("people");
  await page.keyboard.press("Escape");
  await people.waitFor({ state: "detached", timeout: TIMEOUT });
  step = "G opens Settings";
  // G opens Settings.
  await page.keyboard.press("KeyG");
  await settings.waitFor({ timeout: TIMEOUT });
  await page.keyboard.press("Escape");
  await settings.waitFor({ state: "detached", timeout: TIMEOUT });

  await begin("chat window");
  await page.keyboard.press("Enter");
  const chat = page.getByRole("region", { name: "Chat window" });
  await chat.waitFor({ timeout: TIMEOUT });
  await chat.getByLabel("Chat message").fill("Hello");
  await page.keyboard.press("Enter");
  await chat.getByText("Hello").waitFor({ timeout: TIMEOUT });
  await chat.getByRole("tab", { name: "Updates" }).click();
  await chat.getByRole("tab", { name: "Notifications" }).click();
  await shot("3e-chat-notifications");
  await chat.getByRole("button", { name: "Close chat window" }).click();
  await chat.waitFor({ state: "detached", timeout: TIMEOUT });

  await begin("click an NPC");
  // Walk to a spot a few meters from Devon, then click his chest: the click must hit the person
  // (not the floor behind him), walk up to him and open the talk dialog (issue #111).
  const devon = await page.evaluate(() =>
    globalThis.__nineToFiveE2E.spots().find((s) => s.id === "devon-at-office"),
  );
  if (!devon) throw new Error("no NPC devon-at-office in the demo");
  await page.evaluate(
    (d) => globalThis.__nineToFiveE2E.walkTo([d.position[0] - 3.5, d.position[1]]),
    devon,
  );
  await page.waitForFunction(
    (d) => {
      const p = globalThis.__nineToFiveE2E.playerPos();
      return Math.hypot(p[0] - (d.position[0] - 3.5), p[1] - d.position[1]) < 0.6;
    },
    devon,
    { timeout: TIMEOUT },
  );
  const chest = await page.evaluate(() => globalThis.__nineToFiveE2E.spotScreen("devon-at-office"));
  if (!chest) throw new Error("NPC is not on screen");
  // The ray hits the person: an object hit that names Devon, not the floor behind him.
  const hit = await page.evaluate(([x, y]) => globalThis.__nineToFiveE2E.pick(x, y), chest);
  if (hit.surface !== "object" || hit.objectPoint === undefined) {
    throw new Error(`click on an NPC hit ${hit.surface}, not the person`);
  }
  if (
    Math.hypot(hit.objectPoint[0] - devon.position[0], hit.objectPoint[1] - devon.position[1]) > 0.1
  ) {
    throw new Error("click on an NPC named another object");
  }
  // A click from afar walks up to him; a second click, in reach, talks.
  await page.mouse.click(chest[0], chest[1]);
  await page.waitForFunction(
    (d) => {
      const p = globalThis.__nineToFiveE2E.playerPos();
      return Math.hypot(p[0] - d.approach[0], p[1] - d.approach[1]) < 0.5;
    },
    devon,
    { timeout: TIMEOUT },
  );
  const chest2 = await page.evaluate(() =>
    globalThis.__nineToFiveE2E.spotScreen("devon-at-office"),
  );
  await page.mouse.click(chest2[0], chest2[1]);
  const close = page.getByTestId("dock").getByRole("button", { name: /Goodbye/ });
  await close.waitFor({ timeout: TIMEOUT });
  await page.getByText("Delivery lead").first().waitFor({ timeout: TIMEOUT });
  await shot("3f-click-npc");

  await begin("get to know");
  // No LLM in the smoke test: "Get to know" asks its one question (SCR-160, SCR-2542).
  const test = page.getByTestId("social-test");
  await test.click();
  await page.getByTestId("social-question").waitFor({ timeout: TIMEOUT });
  await shot("3f1-social-question");
  await page.getByTestId("social-answer-0").click();
  await page.getByTestId("question-continue").click();
  await page
    .getByTestId("social-dots")
    .and(page.getByLabel("1 of 1"))
    .waitFor({ timeout: TIMEOUT });
  if ((await test.count()) !== 0) throw new Error("Get to know still shown after its question");
  // A bar for each social capital with what the answer added.
  const gains = await page.getByTestId("social-gains").locator("[data-axis]").count();
  if (gains !== 4) throw new Error(`expected 4 gain bars, saw ${String(gains)}`);
  if ((await page.getByTestId("social-hud").getByRole("meter").count()) !== 4) {
    throw new Error("the HUD does not show four social capital bars");
  }
  await shot("3f2-social-capital");
  // After the work talk only Goodbye and Network are left. The answers fall in a random order, so
  // Network may be unlocked: then it is taken. A locked one still lets a click anywhere say Goodbye
  // (SCR-2543, SCR-2670).
  await page
    .getByTestId("dock")
    .getByRole("button", { name: /Work talk/ })
    .click();
  await page.locator('[data-testid^="prompt-choice-"]').first().click();
  await page.getByTestId("question-continue").click();
  await close.waitFor({ timeout: TIMEOUT });
  await shot("3f3-social-circles");
  const network = page.getByTestId("network");
  if ((await network.getAttribute("aria-disabled")) !== "true") {
    await network.click();
    await page.getByTestId("networked").waitFor({ timeout: TIMEOUT });
  }
  const buttons = page.getByTestId("dock").getByRole("button");
  const choices = await buttons.allInnerTexts();
  const others = choices.filter((c) => !/Goodbye|Network/.test(c));
  if (others.length > 0) throw new Error(`unexpected choices: ${others.join(", ")}`);
  await page.mouse.click(640, 120);
  await page.getByTestId("dock").waitFor({ state: "detached", timeout: TIMEOUT });

  await begin("character sheet");
  // The character at the top left opens the character sheet, which lists the talk with Devon.
  await page.getByTestId("character-button").click();
  const sheet = page.getByRole("dialog", { name: "Character sheet" });
  await sheet.waitFor({ timeout: TIMEOUT });
  await sheet.getByRole("tab", { name: "Encounters" }).click();
  await sheet.getByText("1 conversation", { exact: true }).waitFor({ timeout: TIMEOUT });
  await sheet.getByText("Devon", { exact: false }).first().waitFor({ timeout: TIMEOUT });
  await shot("3g-character-sheet");
  await sheet.getByRole("tab", { name: "Identity" }).click();
  await sheet.getByTestId("social-awards").waitFor({ timeout: TIMEOUT });
  await shot("3g2-character-sheet-social");
  await page.keyboard.press("Escape");
  await sheet.waitFor({ state: "detached", timeout: TIMEOUT });

  await begin("hint");
  // A hint pops up over the task list, which stays open (SCR-1563).
  await page.keyboard.press("t");
  const list = page.getByRole("dialog", { name: "Tasks" });
  await list.waitFor({ timeout: TIMEOUT });
  // Time runs on under a Menu window, the bar stands over it, and movement keys do nothing
  // behind it (SCR-2360).
  const under = () =>
    page.evaluate(() => ({
      time: globalThis.document.querySelector(".play__clock").textContent,
      pos: globalThis.__nineToFiveE2E.playerPos(),
      front: globalThis.document.querySelector(".play__clock--front") !== null,
    }));
  const before = await under();
  await page.keyboard.down("s");
  await page.waitForTimeout(1200);
  await page.keyboard.up("s");
  const after = await under();
  if (after.time === before.time) throw new Error(`the clock stopped under Tasks: ${after.time}`);
  if (!after.front) throw new Error("the time bar is behind the task list");
  if (JSON.stringify(after.pos) !== JSON.stringify(before.pos))
    throw new Error(`the player walked behind the task list: ${JSON.stringify([before, after])}`);
  await list.getByTestId("hint-button").click();
  await list.getByTestId("hint-confirm").click();
  await page.getByTestId("task-hint").waitFor({ timeout: TIMEOUT });
  await shot("3g2-hint");
  await page.keyboard.press("Escape");
  await page.getByTestId("task-hint").waitFor({ state: "detached", timeout: TIMEOUT });
  await list.waitFor({ timeout: TIMEOUT });
  await page.keyboard.press("Escape");
  await list.waitFor({ state: "detached", timeout: TIMEOUT });

  await begin("first person");
  // The eye button switches to first person at head height (SCR-049): S backs away from Devon
  // (the way we came), D turns in place, and the button switches back.
  const e2e = () =>
    page.evaluate(() => {
      const h = globalThis.__nineToFiveE2E;
      return { fp: h.firstPerson(), facing: h.facing(), pos: h.playerPos() };
    });
  await page.getByRole("button", { name: "First-person view" }).click();
  const fp0 = await e2e();
  if (!fp0.fp) throw new Error("the eye button did not switch to first person");
  // Slow CI frames make a fixed hold flaky, so each key is held until it has had its effect.
  const hold = async (code, done) => {
    await page.keyboard.down(code);
    let state = await e2e();
    for (let i = 0; i < 20 && !done(state); i += 1) {
      await page.waitForTimeout(200);
      state = await e2e();
    }
    await page.keyboard.up(code);
    await page.waitForTimeout(300);
    return e2e();
  };
  const fp1 = await hold(
    "KeyS",
    (s) => Math.hypot(s.pos[0] - fp0.pos[0], s.pos[1] - fp0.pos[1]) >= 0.3,
  );
  if (Math.hypot(fp1.pos[0] - fp0.pos[0], fp1.pos[1] - fp0.pos[1]) < 0.3) {
    throw new Error("S did not walk backward in first person");
  }
  const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const fp2 = await hold("KeyD", (s) => angle(s.facing, fp1.facing) >= 0.4);
  if (angle(fp2.facing, fp1.facing) < 0.4) throw new Error("D did not turn in first person");
  await shot("3g-first-person");
  await page.getByRole("button", { name: "Third-person view" }).click();
  if ((await e2e()).fp) throw new Error("the eye button did not switch back to third person");

  await begin("windows");
  // The west office has windows on its north wall (SCR-180): the floor draws some, and the
  // view from the south shows them.
  const windows = await page.evaluate(() => globalThis.__nineToFiveE2E.windowCount());
  if (windows < 5)
    throw new Error(`the floor draws ${String(windows)} windows, expected 5 or more`);
  // Walk to the middle of the west office, south of its manual north window, for the picture.
  const spot = [3, 6];
  await page.evaluate((p) => globalThis.__nineToFiveE2E.walkTo(p), spot);
  for (let i = 0; i < 120; i += 1) {
    const s = await e2e();
    if (Math.hypot(s.pos[0] - spot[0], s.pos[1] - spot[1]) < 0.6) break;
    await page.waitForTimeout(500);
  }
  await page.waitForTimeout(1200);
  await shot("3i-windows");
  // Walls in front of the camera fade and take their windows with them; first person shows the
  // north wall's windows at eye height.
  await page.getByRole("button", { name: "First-person view" }).click();
  const north = -Math.PI / 2;
  let facing = (await e2e()).facing;
  for (let i = 0; i < 12 && angle(facing, north) > 0.25; i += 1) {
    facing = (await hold("KeyD", (s) => angle(s.facing, north) <= 0.25)).facing;
  }
  await page.waitForTimeout(600);
  await shot("3i2-windows-first-person");
  // Every NPC is behind a wall from here: no label shows through it (SCR-630).
  const through = await page.evaluate(() => globalThis.__nineToFiveE2E.labelledNpcs());
  if (through.length > 0)
    throw new Error(`first person shows labels through walls: ${through.join(", ")}`);
  await page.getByRole("button", { name: "Third-person view" }).click();
  await page.waitForFunction(() => globalThis.__nineToFiveE2E.labelledNpcs().length > 0);

  await begin("walking NPC");
  // Lena walks her route at fixed times, the first at 09:05 (SCR-110): once she is on her way,
  // a click on her stops her and she turns toward the player.
  await page.waitForFunction(() => globalThis.__nineToFiveE2E.npc("lena-meetings").moving, null, {
    timeout: 120_000,
  });
  const lena0 = await page.evaluate(() => globalThis.__nineToFiveE2E.npc("lena-meetings"));
  // Stand still a few meters ahead of her (the camera follows the player, so clicks need a
  // steady view), then click her as she walks.
  const ahead = [
    lena0.position[0] + Math.cos(lena0.facing) * 3,
    lena0.position[1] + Math.sin(lena0.facing) * 3,
  ];
  await page.evaluate((p) => globalThis.__nineToFiveE2E.walkTo(p), ahead);
  await page.waitForTimeout(3000);
  // Click her once her chest is on the 3D view (not under a panel) and the ray names her.
  let clicked = false;
  for (let i = 0; i < 40 && !clicked; i += 1) {
    await page.waitForTimeout(250);
    clicked = await page.evaluate(() => {
      const h = globalThis.__nineToFiveE2E;
      const at = h.spotScreen("lena-meetings");
      if (!at || globalThis.document.elementFromPoint(at[0], at[1])?.tagName !== "CANVAS")
        return false;
      const hit = h.pick(at[0], at[1]);
      const p = h.npc("lena-meetings").position;
      if (
        !hit.objectPoint ||
        Math.hypot(hit.objectPoint[0] - p[0], hit.objectPoint[1] - p[1]) > 0.3
      )
        return false;
      globalThis.__lenaClick = at;
      return true;
    });
    if (clicked) {
      // Software rendering draws few frames a second and she keeps walking: retry a miss.
      const at = await page.evaluate(() => globalThis.__lenaClick);
      await page.mouse.click(at[0], at[1]);
      await page.waitForTimeout(100);
      clicked = await page.evaluate(() => globalThis.__nineToFiveE2E.npc("lena-meetings").paused);
    }
  }
  if (!clicked) throw new Error("the walking NPC could not be clicked");
  const held = await page.evaluate(() => globalThis.__nineToFiveE2E.npc("lena-meetings"));
  if (!held.paused) throw new Error("a click did not stop the walking NPC");
  await shot("3h-walking-npc");
  await page.keyboard.press("Escape");

  await begin("map popup");
  // A click on the stairs on the full-floor map opens its popup, and "Go to Floor 2" there takes
  // the player upstairs (SCR-230).
  // Opened from the minimap, as on a touch screen: a key pressed right after the Esc above can
  // still be swallowed by the closing panel on a slow runner.
  await page.locator(".play__minimap").click();
  const map = page.getByRole("dialog", { name: "Building map" });
  await map.waitFor({ timeout: TIMEOUT });
  // Time runs on under the map, so the time bar stands over its backdrop (SCR-2332).
  const barZ = await page
    .locator(".play__clock")
    .evaluate((e) => globalThis.getComputedStyle(e).zIndex);
  if (barZ !== "31") throw new Error(`the time bar is behind the map (z-index ${barZ})`);
  // The map draws itself after it appears, so wait for it to place the stairs.
  const stairsAt = await (
    await page.waitForFunction(
      () => {
        const link = globalThis.__nineToFiveE2E.links().find((l) => l.kind === "stairs");
        return link && globalThis.__nineToFiveMap?.(link.position);
      },
      null,
      { timeout: TIMEOUT },
    )
  ).jsonValue();
  await page.mouse.click(stairsAt[0], stairsAt[1]);
  const go = map.getByRole("button", { name: "Go to Floor 2" });
  await go.waitFor({ timeout: TIMEOUT });
  await shot("3j-map-popup");
  const floorBefore = await page.evaluate(() => globalThis.__nineToFiveE2E.floorId());
  await go.click();
  await map.waitFor({ state: "detached", timeout: TIMEOUT });
  await page.waitForFunction((f) => globalThis.__nineToFiveE2E.floorId() !== f, floorBefore, {
    timeout: 120_000,
  });

  await begin("undiscovered floor");
  // A floor not been to shows only its outline (SCR-1041): the player just arrived upstairs, so the third is new.
  await page.keyboard.press("KeyM");
  await map.waitFor({ timeout: TIMEOUT });
  await map.getByRole("combobox", { name: "Floor" }).selectOption({ index: 2 });
  await map.getByRole("img", { name: /: undiscovered/ }).waitFor({ timeout: TIMEOUT });
  await shot("3k-map-undiscovered");
  // The Close button, not Esc: an earlier step can leave the Menu open, which takes Esc first.
  await map.getByRole("button", { name: /^Close/ }).click();
  await map.waitFor({ state: "detached", timeout: TIMEOUT });

  await begin("reload: morning");
  // A reload from the start remembers the room the player starts in, however often (SCR-1390).
  for (let again = 0; again < 2; again += 1) {
    // The second time with the Menu open behind the Settings.
    if (again === 1) await page.getByRole("button", { name: /^Menu/ }).click();
    await page.keyboard.press("KeyG");
    await settings.getByRole("tab", { name: "Saves" }).click();
    // Esc closes the briefing the moment it is on screen, also when the Menu was open before the
    // reload. The page presses it itself: a press sent from here comes some frames later.
    await page.evaluate(() => {
      const { document, KeyboardEvent, MutationObserver } = globalThis;
      globalThis.escPressed = false;
      const watch = new MutationObserver(() => {
        const up = [...document.querySelectorAll('[role="dialog"] button')].some((b) =>
          b.textContent.startsWith("Start the day"),
        );
        if (!up) return;
        watch.disconnect();
        const esc = { key: "Escape", code: "Escape", bubbles: true, cancelable: true };
        document.body.dispatchEvent(new KeyboardEvent("keydown", esc));
        globalThis.escPressed = true;
      });
      watch.observe(document.body, { childList: true, subtree: true });
    });
    await settings.getByRole("button", { name: /Start of the run/ }).click();
    // The morning's briefing opens once the office is drawn again (SCR-1500), so wait for it.
    await page.waitForFunction(() => globalThis.escPressed, undefined, { timeout: TIMEOUT });
    // The briefing takes every key until it is gone.
    const startDay = page.getByRole("button", { name: /^Start the day/ });
    await startDay.waitFor({ state: "detached", timeout: TIMEOUT });
    await page.keyboard.press("KeyM");
    const startRoom = map.getByText(/^Discovered: 1 \/ \d+$/);
    await startRoom.waitFor({ timeout: 10_000 }).catch(async () => {
      // Seen only on CI's Chrome: the key right after the briefing opens no map. Say what was up.
      const up = await page.evaluate(() => {
        const d = globalThis.document;
        const names = [...d.querySelectorAll('[role="dialog"], [role="menu"], .play__wait')];
        return names.map((e) => e.getAttribute("aria-label") ?? e.className).join(", ");
      });
      console.log(`map not open after M, pressing again; on screen: ${up || "nothing"}`);
      await page.keyboard.press("KeyM");
      await startRoom.waitFor({ timeout: TIMEOUT });
    });
    await map.getByRole("button", { name: /^Close/ }).click();
    await map.waitFor({ state: "detached", timeout: TIMEOUT });
  }
  // A reload right after another, on slow frames: the clock still reads 9:00, and the briefing once
  // showed over the old picture first and again after the fade, so a key could fall between the two.
  await page.evaluate(() => {
    const frame = globalThis.requestAnimationFrame.bind(globalThis);
    globalThis.fastFrames = frame;
    globalThis.requestAnimationFrame = (cb) => globalThis.setTimeout(() => frame(cb), 300);
  });
  for (let again = 0; again < 2; again += 1) {
    // A key right after the briefing closes can be lost on slow frames.
    await page.waitForTimeout(1000);
    await page.keyboard.press("KeyG");
    await settings.getByRole("tab", { name: "Saves" }).click();
    // Counts how often a dialog's button to start the day appears.
    await page.evaluate(() => {
      const { document, MutationObserver } = globalThis;
      let there = false;
      globalThis.briefings = 0;
      globalThis.briefingWatch?.disconnect();
      globalThis.briefingWatch = new MutationObserver(() => {
        const now = [...document.querySelectorAll('[role="dialog"] button')].some((b) =>
          b.textContent.startsWith("Start the day"),
        );
        if (now && !there) globalThis.briefings += 1;
        there = now;
      });
      globalThis.briefingWatch.observe(document.body, { childList: true, subtree: true });
    });
    await settings.getByRole("button", { name: /Start of the run/ }).click();
    const startDay = page.getByRole("button", { name: /^Start the day/ });
    await startDay.waitFor({ timeout: TIMEOUT });
    await page.waitForTimeout(2000);
    const shown = await page.evaluate(() => globalThis.briefings);
    if (shown !== 1) throw new Error(`the briefing opened ${shown} times after a reload`);
    await page.keyboard.press("Escape");
    await startDay.waitFor({ state: "detached", timeout: TIMEOUT });
  }
  await page.evaluate(() => {
    globalThis.briefingWatch.disconnect();
    globalThis.requestAnimationFrame = globalThis.fastFrames;
  });

  await begin("back during a run");
  // Back asks first and Stay keeps the run, however often; leaving goes where Back led (SCR-1130).
  const leave = page.getByRole("dialog", { name: "Leave this run?" });
  const runUrl = page.url();
  for (let i = 0; i < 2; i += 1) {
    await page.goBack();
    await leave.getByRole("button", { name: "Stay" }).click();
    await leave.waitFor({ state: "detached", timeout: TIMEOUT });
    if (page.url() !== runUrl) throw new Error(`Stay left the run: ${page.url()}`);
  }
  await page.goBack();
  await leave.getByRole("button", { name: "Leave anyway" }).click();
  await page.waitForURL(/#\/play$/, { timeout: TIMEOUT });
  await page.locator(".play").waitFor({ state: "detached", timeout: TIMEOUT });

  await begin("world editor");
  await page.goto(`${PAGE_URL}#/plans`);
  await page.getByRole("button", { name: "Tutorial", exact: true }).click();
  await page.getByText("Full World Test").first().waitFor({ timeout: TIMEOUT });
  await shot("4-world-editor");

  await begin("world viewer");
  await page
    .locator("tr", { hasText: "Full World Test" })
    .first()
    .getByRole("link", { name: "Inspect" })
    .click();
  await page.getByRole("tab", { name: "Blueprint" }).waitFor({ timeout: TIMEOUT });
  // Tabs with a previewer say so, and the header says what kind of world this is (SCR-1311).
  await page.getByTestId("world-kind").getByText("Tutorial world").waitFor({ timeout: TIMEOUT });
  await page
    .locator('[role="tab"][title^="Has a previewer"]')
    .first()
    .waitFor({ timeout: TIMEOUT });
  await page.getByRole("tab", { name: "Library" }).click();
  await page.getByRole("tab", { name: "Objects" }).click();
  await page.getByText("lib/furnishing-bank.json").first().waitFor({ timeout: TIMEOUT });
  await shot("5-world-viewer");

  step = "world viewer pictures";
  // Every picture of the image bank and of the layout draws (SCR-550).
  for (const [section, element] of [
    ["Library", "Images"],
    ["Manifest", "Pictures"],
  ]) {
    await page.getByRole("tab", { name: section }).click();
    await page.getByRole("tab", { name: element }).click();
    await page.getByRole("tab", { name: "Preview" }).click();
    const images = page.locator("img.scn-image");
    await images.first().waitFor({ timeout: TIMEOUT });
    await page.waitForFunction(
      () =>
        [...globalThis.document.querySelectorAll("img.scn-image")].every(
          (i) => i.complete && i.naturalWidth > 0,
        ),
      undefined,
      { timeout: TIMEOUT },
    );
    await shot(`5g-preview-${element.toLowerCase()}`);
  }
  // Back where the next step expects to be.
  await page.getByRole("tab", { name: "Library" }).click();
  await page.getByRole("tab", { name: "Objects" }).click();
  await page.getByRole("tab", { name: "Manifest" }).click();
  await page.getByRole("tab", { name: "NPCs" }).click();
  await shot("5a-go-to-buttons");
  await page.getByRole("button", { name: "Validate JSON" }).click();
  await page.getByText(/Valid: matches setup/).waitFor({ timeout: TIMEOUT });
  await page.getByRole("tab", { name: "Schema" }).click();
  await page.getByRole("textbox", { name: /setup.*schema/ }).waitFor({ timeout: TIMEOUT });
  await shot("5a2-schema-tab");
  await page.getByRole("tab", { name: "Edit" }).click();
  // The characters open in their visual editor, with the figure turning (SCR-700).
  await page.getByRole("tab", { name: "Characters" }).click();
  await page.getByTestId("character-preview").locator("canvas").waitFor({ timeout: TIMEOUT });
  await shot("5a3-character-editor");
  // Decor opens on its sample room; a built-in world shows its buttons off (SCR-2600, SCR-2601).
  await page.getByRole("tab", { name: "Library" }).click();
  await page.getByRole("tab", { name: "Decor" }).click();
  await page.getByTestId("room-preview").locator("canvas").waitFor({ timeout: TIMEOUT });
  const addFinish = page.getByRole("button", { name: "Add finish" });
  if ((await addFinish.getAttribute("aria-disabled")) !== "true")
    throw new Error("a built-in world's finishes can be added to");
  await shot("5a3b-decor-editor");
  await page.getByRole("tab", { name: "Manifest" }).click();
  await page.getByRole("tab", { name: "NPCs" }).click();
  await page
    .getByRole("group", { name: "Dependencies" })
    .getByRole("button", { name: "People" })
    .click();
  // People open in their visual view too (SCR-1241).
  await page.getByTestId("character-preview").locator("canvas").waitFor({ timeout: TIMEOUT });
  await page.getByRole("button", { name: "▶ Play voice" }).click();
  await shot("5a4-people-view");
  await page.getByRole("tab", { name: "Edit" }).click();
  await page.getByText("lib/people-bank.json").first().waitFor({ timeout: TIMEOUT });
  await page.getByRole("tab", { name: "Objects" }).click();

  await begin("world editor create from ai");
  await page.getByRole("tab", { name: "Create from AI" }).first().click();
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: TIMEOUT }),
    page.getByRole("button", { name: "Download spec" }).click(),
  ]);
  if (!download.suggestedFilename().endsWith(".zip")) throw new Error("Download spec is not a zip");
  await page.getByRole("button", { name: "Copy AI instructions" }).waitFor();
  await shot("5b-create-from-ai");

  await begin("world editor unsaved changes");
  await page.goto(`${PAGE_URL}#/plans`);
  await page.getByRole("button", { name: "Create world" }).click();
  await page.getByLabel("World name").fill("Smoke Edit");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.getByRole("tab", { name: "Blueprint" }).waitFor({ timeout: TIMEOUT });
  const save = page.getByRole("button", { name: "Save", exact: true });
  const discard = page.getByRole("button", { name: "Discard changes" });
  const box = page.locator(".scn-floor textarea").first();
  const dirtyEdit = async () => {
    await box.click();
    await page.keyboard.press("Control+End");
    await page.keyboard.type(" ");
  };
  if (await save.first().isEnabled()) throw new Error("Save is enabled with no edits");
  await dirtyEdit();
  if (!(await save.first().isEnabled())) throw new Error("an edit did not enable Save");
  // While unsaved, View, Play and Create from AI are off (SCR-1790).
  for (const off of [
    page.getByRole("tab", { name: "View" }),
    page.getByRole("button", { name: "Play", exact: true }),
    page.getByRole("tab", { name: "Create from AI" }).first(),
  ])
    if ((await off.getAttribute("aria-disabled")) !== "true")
      throw new Error("something is on while the world is unsaved");
  // Discard is held: a click keeps the edit.
  await discard.last().click();
  await page.waitForTimeout(300);
  if (!(await save.first().isEnabled())) throw new Error("a click discarded the edit");
  await discard.last().hover();
  await page.mouse.down();
  for (let i = 0; i < 50 && (await save.first().isEnabled()); i += 1)
    await page.waitForTimeout(100);
  await page.mouse.up();
  if (await save.first().isEnabled()) throw new Error("Discard did not clear the edit");
  await dirtyEdit();
  await page.getByRole("link", { name: "Editor", exact: true }).click();
  await page.getByRole("dialog").getByText("Unsaved changes").waitFor({ timeout: TIMEOUT });
  await shot("5c-unsaved-changes");
  await page.getByRole("button", { name: "Stay and keep editing" }).click();
  if (!page.url().includes("#/plans/")) throw new Error("Stay left the editor");
  await save.first().click();
  for (let i = 0; i < 100 && (await save.first().isEnabled()); i += 1)
    await page.waitForTimeout(100);
  if (await save.first().isEnabled()) throw new Error("Save did not finish");
  await begin("world editor blueprint view and help");
  await page.getByRole("tab", { name: "View" }).click();
  await page.getByRole("button", { name: "Copy problem list" }).waitFor({ timeout: TIMEOUT });
  await shot("5d-blueprint-view");
  // A click flashes a room; a second click on it opens Test, filtered to that room.
  await page.locator(".fp-svg").scrollIntoViewIfNeeded();
  const room = await page.locator("polygon.fp-space").first().boundingBox();
  const inRoom = [room.x + room.width / 2, room.y + room.height / 3];
  await page.mouse.click(...inRoom);
  await page.locator(".fp-flash").waitFor({ timeout: TIMEOUT });
  await page.mouse.click(...inRoom);
  await page.getByRole("heading", { name: "Test in Play" }).waitFor({ timeout: TIMEOUT });
  await page.getByText(/^Raw blueprint only\./).waitFor({ timeout: TIMEOUT });
  if ((await page.getByLabel("Filter start rooms").inputValue()) === "")
    throw new Error("the clicked room is not filtered in Test");
  // Leaving a run started here comes back to Test with the room still picked (SCR-1790).
  const playFrom = page.getByRole("button", { name: /^Play from / });
  const label = await playFrom.textContent();
  await playFrom.click();
  await page.locator(".play canvas").first().waitFor({ timeout: TIMEOUT });
  await page.waitForTimeout(1500);
  // A blueprint test's map teleports to any room, with no perk.
  await page.keyboard.press("KeyM");
  const testMap = page.locator("canvas.play__map-canvas");
  await testMap.click();
  await page.getByRole("button", { name: "Teleport", exact: true }).click();
  await testMap.waitFor({ state: "detached", timeout: TIMEOUT });
  // Esc, X, X leaves: the menu, its Exit, then the same key again (SCR-2330).
  await page.keyboard.press("Escape");
  await page.keyboard.press("KeyX");
  await page.getByRole("alertdialog", { name: "Exit?" }).waitFor({ timeout: TIMEOUT });
  await page.keyboard.press("KeyX");
  await page.getByRole("heading", { name: "Test in Play" }).waitFor({ timeout: TIMEOUT });
  if ((await playFrom.textContent()) !== label)
    throw new Error("the picked start room was not kept");
  await page.getByRole("tab", { name: "Edit" }).first().click();
  await page.getByRole("button", { name: "Help", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search the help" }).waitFor({ timeout: TIMEOUT });
  await shot("5e0-world-editor-help");
  await page.getByRole("button", { name: "How it fits together" }).click();
  await page.getByRole("img", { name: /use names from/ }).waitFor({ timeout: TIMEOUT });
  const overflow = await page.getByRole("dialog").evaluate((el) => el.scrollWidth - el.clientWidth);
  if (overflow > 0) throw new Error(`the world help scrolls sideways by ${overflow}px`);
  await shot("5e-world-map-help");
  await page.getByRole("button", { name: "Close", exact: true }).click();

  await begin("studio");
  await page.goto(`${PAGE_URL}#/studio`);
  await page.getByLabel("World", { exact: true }).selectOption({ label: "Topple & Co." });
  await page.getByRole("button", { name: "Play Wind-up Waltz" }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).waitFor({ timeout: TIMEOUT });
  if (await page.locator("[data-menu-player]").isVisible())
    throw new Error("the menu player shows over the Studio");
  await shot("5f0-studio");
  await page.getByRole("link", { name: "Inspect Topple & Co." }).first().click();
  await page.getByTestId("audio-bank-preview").waitFor({ timeout: TIMEOUT });

  await begin("world editor objects");
  // A world with models: the built-in Full World Test's Objects preview (SCR-1790).
  await page.getByRole("link", { name: "Editor", exact: true }).click();
  await page.getByRole("button", { name: "Tutorial", exact: true }).click();
  await page
    .locator("tr", { hasText: "Full World Test" })
    .first()
    .getByRole("link", { name: "Inspect" })
    .click();
  await page.getByRole("tab", { name: "Library" }).click();
  await page.getByRole("tab", { name: "Objects" }).click();
  await page.getByRole("tab", { name: "Preview" }).click();
  await page.getByTestId("glb-preview").locator("canvas").waitFor({ timeout: TIMEOUT });
  await shot("5f-objects-preview");
  // Nothing unsaved now, so leaving asks nothing.
  await page.getByRole("link", { name: "Editor", exact: true }).click();
  await page.getByRole("button", { name: "Create world" }).waitFor({ timeout: TIMEOUT });
  // Delete the world again so the run leaves nothing behind.
  await page.getByRole("button", { name: "User", exact: true }).click();
  const mine = page.locator("tr", { hasText: "Smoke Edit" }).first();
  // Delete is held for one second (SCR-991, SCR-1350): a click must leave the world there.
  const del = mine.getByRole("button", { name: /Delete/ });
  await del.click();
  await page.waitForTimeout(300);
  if ((await mine.count()) === 0) throw new Error("a click deleted the world");
  await del.hover();
  await page.mouse.down();
  await mine.waitFor({ state: "detached", timeout: TIMEOUT });
  await page.mouse.up();
} catch (e) {
  await shot(`failed-${step.replace(/[^a-z0-9]+/gi, "-")}`).catch(() => undefined);
  const where = await page
    .evaluate(() => {
      const doc = globalThis.document;
      const a = doc.activeElement;
      const dialogs = [...doc.querySelectorAll('[role="dialog"]')].map((d) =>
        d.getAttribute("aria-label"),
      );
      return `focus=${a ? `${a.tagName}.${String(a.className)} "${(a.textContent ?? "").slice(0, 40)}"` : "none"} dialogs=${JSON.stringify(dialogs)}`;
    })
    .catch(() => "page unavailable");
  console.log(`state at failure: ${where}`);
  const keyTrace = await page
    .evaluate(async () => {
      const seen = [];
      const w = globalThis;
      const capture = (e) => seen.push(`window-capture:${e.code}`);
      const bubble = (e) => seen.push(`window-bubble:${e.code}:${String(e.defaultPrevented)}`);
      w.addEventListener("keydown", capture, { capture: true });
      w.addEventListener("keydown", bubble);
      w.document.body.dispatchEvent(
        new w.KeyboardEvent("keydown", { code: "KeyG", key: "g", bubbles: true }),
      );
      await new Promise((r) => setTimeout(r, 300));
      w.removeEventListener("keydown", capture, { capture: true });
      w.removeEventListener("keydown", bubble);
      const menus = w.document.querySelectorAll('[role="menu"]').length;
      const settings = w.document.querySelectorAll('[aria-label="Settings"]').length;
      return `${seen.join(",")} menus=${String(menus)} settingsNow=${String(settings)}`;
    })
    .catch((err) => `trace failed: ${String(err)}`);
  console.log(`key trace: ${keyTrace}`);
  errors.push(
    `step "${step}": ${e instanceof Error ? e.message.split("\n").slice(0, 4).join(" | ") : String(e)}`,
  );
}
await smokeMobile(browser, PAGE_URL, OUT, errors, TIMEOUT);
await smokeSpeed(browser, PAGE_URL, errors, TIMEOUT);
await smokeHelp(browser, PAGE_URL, errors, TIMEOUT);
await browser.close();

if (errors.length > 0) {
  console.error(`Smoke test failed:\n${errors.map((e) => `  - ${e}`).join("\n")}`);
  process.exit(1);
}
console.log(`Smoke test passed; screenshots in ${OUT}`);
