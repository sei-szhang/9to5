// Phone part of the smoke test (SCR-251): the Play HUD and its windows on an iPhone 13 and a
// Pixel 7 profile. Fails when a panel reaches past the screen or two HUD blocks cover each other.
import { join } from "node:path";
import { devices } from "playwright-core";

const PANELS = [
  ".characterhud",
  ".tracker",
  ".play__corner",
  ".play__clock",
  ".play__start",
  ".play__start-list",
  ".chatwin",
  ".play__dialog",
  ".play__map",
  ".computer__screen",
  ".play__map-popup",
  ".play__assist",
  ".mailicon",
  ".ui-toast",
];
/** HUD blocks that must not overlap each other. */
const HUD = [
  ".characterhud",
  ".tracker",
  ".play__corner",
  ".play__clock",
  ".play__start",
  ".play__hint",
  ".chatwin",
  ".ui-toast",
];

async function checkLayout(page, what, errors) {
  const problems = await page.evaluate(
    ({ panels, hud }) => {
      const doc = globalThis.document;
      const { innerWidth: w, innerHeight: h } = globalThis;
      const rect = (s) => doc.querySelector(s)?.getBoundingClientRect();
      const out = [];
      for (const s of panels) {
        const r = rect(s);
        if (r && (r.left < -1 || r.top < -1 || r.right > w + 1 || r.bottom > h + 1)) {
          const box = [r.left, r.top, r.right, r.bottom].map(Math.round).join(",");
          out.push(`${s} [${box}] exceeds ${String(w)}x${String(h)}`);
        }
      }
      // An open window covers the HUD on purpose.
      if (!doc.querySelector(".computer, .play__scrim, .play__map-scrim, .play__dialog")) {
        hud.forEach((a, i) => {
          for (const b of hud.slice(i + 1)) {
            const p = rect(a);
            const q = rect(b);
            if (p && q && p.left < q.right - 1 && q.left < p.right - 1)
              if (p.top < q.bottom - 1 && q.top < p.bottom - 1) out.push(`${a} overlaps ${b}`);
          }
        });
      }
      return out;
    },
    { panels: PANELS, hud: HUD },
  );
  problems.push(...(await page.evaluate(closeButtonProblems)));
  problems.push(...(await page.evaluate(clockRowProblems)));
  for (const p of problems) errors.push(`${what}: ${p}`);
}

/**
 * On an upright phone the clock bar reaches the notice in its row, or else the screen's edge
 * (SCR-1596). A window open or not, a hidden notice takes no room.
 */
function clockRowProblems() {
  const { innerWidth: w, innerHeight: h, document: doc } = globalThis;
  const clock = doc.querySelector(".play__clock")?.getBoundingClientRect();
  if (!clock || w > h) return [];
  const row = [...doc.querySelectorAll(".ui-toast")]
    .filter((t) => t.getClientRects().length > 0)
    .map((t) => t.getBoundingClientRect())
    .filter((t) => t.bottom > clock.top && t.top < clock.bottom);
  const gap = Math.round(Math.min(w, ...row.map((t) => t.left)) - clock.right);
  return gap > 16 ? [`the clock bar stops ${String(gap)} px short`] : [];
}

/**
 * With no notice left, the clock bar fills its row even if the width measured for the last one is
 * still set, as after a missed measurement (SCR-1640). Read in one go, before anything re-measures.
 */
async function checkClockLetsGo(page, what, errors, timeout) {
  await page.evaluate(() => {
    for (const b of globalThis.document.querySelectorAll(".ui-toast .ui-close")) b.click();
  });
  const handle = await page.waitForFunction(
    () => {
      const doc = globalThis.document;
      if (doc.querySelector(".ui-toast")) return false;
      const play = doc.querySelector(".play");
      play.style.setProperty("--clock-width", "100px");
      const clock = doc.querySelector(".play__clock").getBoundingClientRect();
      play.style.removeProperty("--clock-width");
      return { gap: Math.round(globalThis.innerWidth - clock.right) };
    },
    null,
    { timeout },
  );
  const { gap } = await handle.jsonValue();
  if (gap > 16) errors.push(`${what}: the clock bar stays ${String(gap)} px short`);
}

/** Two fingers spreading over an open popup leave the page at its own size (SCR-2430). */
async function checkNoPageZoom(context, page, what, errors) {
  const cdp = await context.newCDPSession(page);
  const { width, height } = page.viewportSize();
  const touch = (type, gap) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        gap === undefined
          ? []
          : [-gap, gap].map((dx, id) => ({ x: width / 2 + dx, y: height / 2, id })),
    });
  await touch("touchStart", 30);
  for (let gap = 40; gap <= 150; gap += 10) await touch("touchMove", gap);
  await touch("touchEnd");
  await page.waitForTimeout(500);
  const scale = await page.evaluate(() => globalThis.visualViewport.scale);
  if (scale > 1.01) errors.push(`${what}: a pinch zoomed the page to ${String(scale)}`);
  await cdp.detach();
}

/**
 * First person on a phone, upright and sideways (SCR-2470): a joystick appears under a left thumb,
 * walks while a right thumb looks, goes when let go and comes back where the next press lands. No
 * shortcut key shows anywhere (SCR-2471).
 */
async function checkStick(context, page, what, out, errors, timeout) {
  const cdp = await context.newCDPSession(page);
  const upright = page.viewportSize();
  const touch = (type, ...points) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y, id]) => ({ x, y, id })),
    });
  const pose = () =>
    page.evaluate(() => {
      const h = globalThis.__nineToFiveE2E;
      return { pos: h.playerPos(), facing: h.facing() };
    });
  const stick = page.locator(".play__stick");
  const on = page.locator(".play__stick--on");
  await page.getByRole("button", { name: "First-person view" }).tap();
  for (const size of [upright, { width: upright.height, height: upright.width }]) {
    const at = `${what} ${size.width > size.height ? "sideways" : "upright"}`;
    await page.setViewportSize(size);
    await page.waitForTimeout(300);
    const left = [size.width * 0.25, size.height * 0.6, 1];
    const right = [size.width * 0.75, size.height * 0.5, 2];
    const before = await pose();
    await touch("touchStart", left);
    await on.waitFor({ timeout });
    const box = await stick.boundingBox();
    const off = Math.hypot(box.x + box.width / 2 - left[0], box.y + box.height / 2 - left[1]);
    if (off > 2) errors.push(`${at}: the joystick is ${String(off)} px from the thumb`);
    await touch("touchStart", left, right);
    const pushed = [left[0], left[1] - 80, 1];
    await touch("touchMove", pushed, [right[0] + 60, right[1], 2]);
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(out, `m-${at.replaceAll(" ", "-").toLowerCase()}.png`) });
    const after = await pose();
    const walked = Math.hypot(after.pos[0] - before.pos[0], after.pos[1] - before.pos[1]);
    if (walked < 0.1 && Math.abs(after.facing - before.facing) < 0.1)
      errors.push(`${at}: two thumbs neither walked nor looked`);
    if (Math.abs(after.facing - before.facing) < 0.1) errors.push(`${at}: the view did not turn`);
    await touch("touchEnd");
    await on.waitFor({ state: "detached", timeout });
    await stick.waitFor({ state: "hidden", timeout });
    const again = [size.width * 0.3, size.height * 0.5, 3];
    await touch("touchStart", again);
    await on.waitFor({ timeout });
    await touch("touchEnd");
    const keys = await page.evaluate(
      () =>
        [...globalThis.document.querySelectorAll("kbd")].filter((k) => k.getClientRects().length)
          .length,
    );
    if (keys > 0) errors.push(`${at}: ${String(keys)} shortcut keys show`);
  }
  await page.setViewportSize(upright);
  await page.getByRole("button", { name: "Third-person view" }).tap();
  await cdp.detach();
}

/** Every popup's close button sits in the top right corner of its popup (SCR-370). */
function closeButtonProblems() {
  const out = [];
  for (const button of globalThis.document.querySelectorAll(".ui-close, .chatwin__close")) {
    const box = button.closest("[role=dialog], .computer__screen, .chatwin");
    if (!box) continue;
    const b = button.getBoundingClientRect();
    const d = box.getBoundingClientRect();
    if (d.right - b.right > 48 || b.top - d.top > 48) {
      out.push(
        `close button of ${box.getAttribute("aria-label") ?? box.className} is not top right`,
      );
    }
  }
  return out;
}

/** Runs the phone steps in `browser`, saving screenshots to `out` and adding problems to `errors`. */
export async function smokeMobile(browser, url, out, errors, timeout) {
  for (const name of ["iPhone 13", "Pixel 7"]) {
    const context = await browser.newContext({ ...devices[name] });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(`${name} pageerror: ${e.message}`));
    const slug = name.toLowerCase().replace(" ", "-");
    let step = "lobby";
    const check = async (what) => {
      step = what;
      await checkLayout(page, `${name} ${what}`, errors);
      await page.screenshot({ path: join(out, `m-${slug}-${what}.png`) });
      console.log(`ok  ${name} ${what}`);
    };
    const open = async (key, label, what = label.toLowerCase()) => {
      await page.keyboard.press(key);
      const dialog = page.getByRole("dialog", { name: label });
      await dialog.waitFor({ timeout });
      await check(what);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached", timeout });
    };
    try {
      await page.goto(`${url}#/play`);
      await page.getByRole("button", { name: "Tutorial", exact: true }).click({ timeout });
      // Customize waits for the world's first EP, and says so (SCR-2442).
      const customize = page.getByRole("button", { name: "Customize perks of Tutorial: Perks" });
      await customize.tap({ timeout, force: true }); // Playwright waits on aria-disabled
      await page.getByText("Earn some EP by playing!").waitFor({ timeout });
      await seedEp(page, "preset/tutorial-perks", 1);
      await page.reload();
      await page.getByRole("button", { name: "Tutorial", exact: true }).click({ timeout });
      // A tap on a perk pops its text up on screen; a tap elsewhere closes it (SCR-1660).
      await page.locator('[aria-label="Customize perks of Tutorial: Perks"]:not([data-why])').tap({
        timeout,
      });
      await page.locator(".perk__app").first().tap({ timeout });
      const tip = page.getByTestId("perk-info");
      await tip.waitFor({ timeout });
      await check("perks");
      const box = await tip.boundingBox();
      const { width, height } = page.viewportSize();
      if (
        !box ||
        box.x < 0 ||
        box.y < 0 ||
        box.x + box.width > width ||
        box.y + box.height > height
      )
        errors.push(`${name} perks: the popup is off screen`);
      await page.getByTestId("perk-ep").tap();
      await tip.waitFor({ state: "detached", timeout });
      await page.getByRole("button", { name: "Close" }).click();
      await page.locator('a[href="#/play/preset%2Ffull-world-test"]').click({ timeout });
      const picker = page.getByRole("dialog", { name: "Full World Test" });
      await picker.waitFor({ timeout });
      await check("scenarios");
      await picker.getByRole("button", { name: /^Start as/ }).click();
      const intro = page.getByRole("dialog", { name: "Welcome" });
      await intro.waitFor({ timeout });
      await check("intro");
      await checkNoPageZoom(context, page, `${name} intro`, errors);
      await intro.getByRole("button", { name: /^Start/ }).click();
      await intro.waitFor({ state: "detached", timeout });
      const controls = page.getByRole("dialog", { name: "Basic controls" });
      await controls.waitFor({ timeout });
      await check("controls");
      // No help dialog may stand in the way of the checks below.
      await controls.getByText("Show in-game help").tap();
      await controls.tap({ position: { x: 5, y: 5 } });
      await controls.waitFor({ state: "detached", timeout });
      await check("hud");
      await checkClockLetsGo(page, `${name} stale clock`, errors, timeout);
      // The prompt is a button that does what a tap on the object does (SCR-1461).
      await page.getByRole("button", { name: "Use the computer" }).tap();
      const computer = page.locator(".computer__screen");
      await computer.waitFor({ timeout });
      await page.keyboard.press("Escape");
      await computer.waitFor({ state: "detached", timeout });
      await open("KeyT", "Tasks");
      await open("KeyC", "Calendar");
      await open("KeyR", "Directory");
      await open("KeyH", "Character sheet", "sheet");
      await page.getByRole("button", { name: "Menu", exact: true }).click();
      await page.getByRole("menuitem", { name: /^Chat/ }).click();
      await page.getByRole("region", { name: "Chat window" }).waitFor({ timeout });
      await check("chat");
      await page.getByRole("button", { name: "Close chat window" }).click();
      // The largest UI scale must still fit.
      await page.keyboard.press("KeyG");
      const settings = page.getByRole("dialog", { name: "Settings" });
      await settings.getByRole("tab", { name: "UI", exact: true }).click();
      // Every slider at its largest, the master included.
      for (const slider of await settings.getByRole("checkbox").all()) await slider.uncheck();
      for (const slider of await settings.getByRole("slider").all()) await slider.fill("4");
      // The new scale previews, and the dialog's top stays put from tab to tab, also enlarged.
      await check("settings-130-preview");
      const sideways = await settings.evaluate((d) => d.scrollWidth - d.clientWidth);
      if (sideways > 1) throw new Error(`Settings scrolls sideways by ${String(sideways)} px`);
      const tops = new Set();
      for (const tab of ["Saves", "Controls", "Log", "UI"]) {
        await settings.getByRole("tab", { name: tab }).click();
        tops.add(Math.round((await settings.boundingBox()).y));
      }
      if (tops.size !== 1) throw new Error(`Settings top moves: ${[...tops].join()}`);
      await settings.getByRole("button", { name: "Save settings" }).click();
      await check("settings-130");
      await page.keyboard.press("Escape");
      await settings.waitFor({ state: "detached", timeout });
      await check("hud-130");
      await open("KeyT", "Tasks", "tasks-130");
      await checkStick(context, page, `${name} joystick`, out, errors, timeout);
      // A tap on the map's stairs opens their popup, which must fit too (SCR-230).
      await page.locator(".play__minimap").tap();
      const map = page.getByRole("dialog", { name: "Building map" });
      await map.waitFor({ timeout });
      // A phone's map opens around the player; the stairs may be off to a side (SCR-1590).
      // It is on only once its canvas has a size, so wait, then let the whole floor be drawn.
      await map.locator(".ui-map-zoom__reset:not([aria-disabled])").tap({ timeout });
      await page.evaluate(
        () =>
          new Promise((done) => {
            globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(done));
          }),
      );
      const stairs = await (
        await page.waitForFunction(
          () => {
            const link = globalThis.__nineToFiveE2E.links().find((l) => l.kind === "stairs");
            return link && globalThis.__nineToFiveMap?.(link.position);
          },
          null,
          { timeout },
        )
      ).jsonValue();
      await page.touchscreen.tap(stairs[0], stairs[1]);
      await map.getByRole("button", { name: "Go to Floor 2" }).waitFor({ timeout });
      await check("map-popup-130");
    } catch (e) {
      await page.screenshot({ path: join(out, `failed-${slug}.png`) }).catch(() => undefined);
      errors.push(`${name} after "${step}": ${String(e).split("\n").slice(0, 3).join(" | ")}`);
    }
    await context.close();
  }
}

/** Puts banked EP in the world's progress, as an earlier run would have left it. */
function seedEp(page, world, ep) {
  return page.evaluate(
    ([key, text]) =>
      new Promise((resolve, reject) => {
        const open = globalThis.indexedDB.open("nine-to-five");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction("images", "readwrite");
          tx.objectStore("images").put(new Blob([text], { type: "application/json" }), key);
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    [`progress:${world}`, JSON.stringify({ version: 1, ep, best: {} })],
  );
}
