// Browser smoke test of the web version (SCR-1280): serves dist/web under /9to5/, as GitHub Pages
// does, and checks that songs are downloaded only when wanted, that a missing one does not stop
// anything, and that an exported world still has its music. The browser blocks sound before a
// click, as a desktop browser does, and the single file is checked for that too (SCR-1320). Run
// after `npm run build` and `npm run build:web`.
import { createReadStream, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const WEB = join(fileURLToPath(new URL("..", import.meta.url)), "dist/web");
const TIMEOUT = 30_000;

const server = createServer((request, response) => {
  const path = decodeURIComponent((request.url ?? "").split("?")[0]);
  const rel = path === "/9to5/" ? "9to5.html" : /^\/9to5\/(audio\/[\w-]+\.\w+)$/.exec(path)?.[1];
  try {
    const file = join(WEB, rel);
    response.writeHead(200, {
      "content-type": rel.endsWith(".html") ? "text/html" : "audio/mpeg",
      "content-length": statSync(file).size,
    });
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const url = `http://127.0.0.1:${server.address().port}/9to5/`;

const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : process.env.CI
      ? { channel: "chrome" }
      : {}),
  // Playwright would let every page play at once, which hides what a person sees.
  ignoreDefaultArgs: ["--autoplay-policy=no-user-gesture-required"],
  args: [
    "--autoplay-policy=document-user-activation-required",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--no-sandbox",
  ],
});
const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failures.push(what);
};

/** A new page that records the songs it asks for and its errors. */
async function open(hash = "", broken = () => false) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const songs = [];
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    // A song made to fail logs its own 404; everything else is a fault, a CSP refusal included.
    if (m.type() === "error" && !/status of 404/.test(m.text())) errors.push(m.text());
  });
  await page.route("**/audio/*", (route) => {
    const name = route.request().url().split("/").pop();
    songs.push(name);
    return broken(name) ? route.fulfill({ status: 404 }) : route.continue();
  });
  await page.goto(`${url}${hash}`);
  return { page, songs, errors, context };
}

/** Waits until `done` holds, or for TIMEOUT. */
async function until(done) {
  const end = Date.now() + TIMEOUT;
  while (!(await done()) && Date.now() < end) await new Promise((r) => setTimeout(r, 100));
  return done();
}

/** The menu player as it looks: the middle key's name and the progress line. */
const shown = async (page) => ({
  key: await page
    .locator("[data-menu-player] button", { has: page.locator("path") })
    .nth(1)
    .getAttribute("aria-label"),
  at: Number(
    await page.getByRole("progressbar", { name: "Song progress" }).getAttribute("aria-valuenow"),
  ),
});

/**
 * With sound blocked: a click or key press on the welcome screen starts the music (SCR-1380). A
 * link straight to a screen shows Play, which starts it. Pause then stays.
 */
async function blocked(address, name) {
  const key = (page) => page.getByRole("button", { name: /^(Play|Pause) music$/ });
  for (const how of ["a click", "a key press", "the Play key"]) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const direct = how === "the Play key";
    await page.goto(direct ? `${address}#/about` : address);
    // No query before the game has tried to play: Playwright's queries count as a user's gesture,
    // which would let it.
    await page.waitForTimeout(3000);
    if (direct)
      check(
        await until(async () => (await shown(page)).key === "Play music"),
        `${name}: blocked music shows Play`,
      );
    if (how === "a click") await page.getByRole("heading", { level: 1 }).click();
    else if (how === "a key press") await page.keyboard.press("Tab");
    else await key(page).click();
    check(
      await until(async () => {
        const now = await shown(page);
        return now.key === "Pause music" && now.at > 0;
      }),
      `${name}: ${how} starts it, and the bar moves`,
    );
    await key(page).click();
    await page.getByRole("heading", { level: 1 }).click();
    await page.waitForTimeout(500);
    check((await shown(page)).key === "Play music", `${name}: paused music stays paused`);
    await context.close();
  }
}

/** A page killed while the office loads (SCR-2380): the next one says so in its log, on Low. */
async function crashed() {
  const first = await open("#/play/preset%2Ftopple-and-co");
  await first.page.locator(".play__loading").waitFor({ timeout: TIMEOUT });
  await first.page.waitForFunction(
    () => JSON.parse(globalThis.localStorage.getItem("9to5-last-page") ?? "{}").loading,
    null,
    { timeout: TIMEOUT },
  );
  const cdp = await first.context.newCDPSession(first.page);
  const dead = first.page.waitForEvent("crash", { timeout: TIMEOUT });
  cdp.send("Page.crash").catch(() => undefined);
  await dead;

  const page = await first.context.newPage();
  await page.goto(`${url}#/about`);
  const log = page.getByText(/The page stopped without closing while loading the office/);
  check(await until(async () => (await log.count()) > 0), "the log says where the page stopped");
  check(
    (await page.getByText(/\| .*Loading at high quality/).count()) > 0,
    "and holds the end of the lost log",
  );
  await page.goto(`${url}#/play/preset%2Ftopple-and-co`);
  await page.getByText("Graphics quality is now Low").waitFor({ timeout: 2 * TIMEOUT });
  check(true, "after a crash while loading, the office loads on Low and says so");
  await page.close();
  const third = await first.context.newPage();
  await third.goto(`${url}#/about`);
  await third.waitForTimeout(500);
  check(
    (await third.getByText(/The page stopped without closing/).count()) === 0,
    "a page that was closed is not taken for a crash",
  );
  await first.context.close();
}

try {
  await blocked(pathToFileURL(join(WEB, "../9to5.html")).href, "single file");
  await blocked(url, "web");

  const menu = await open();
  // The first song may load in the background so that it starts at once, but no other does.
  // Wait before looking at the page: Playwright's looks count as a click and let the music start.
  await menu.page.waitForTimeout(1500);
  await menu.page.getByRole("heading", { level: 1 }).waitFor({ timeout: TIMEOUT });
  check(
    menu.songs.every((name) => name === "clock-in.mp3"),
    "the menu shows having asked for no more than the first song",
  );
  await menu.page.getByRole("heading", { level: 1 }).click();
  check(
    await until(() => menu.songs.includes("first-light.mp3")),
    "the first song plays and the next is downloaded ahead",
  );
  check(menu.songs[0] === "clock-in.mp3", "the first song is Clock In");
  check(menu.errors.length === 0, `menu without errors ${menu.errors.join("; ")}`);
  await menu.context.close();

  const gone = await open("", (name) => name === "clock-in.mp3");
  await gone.page.getByRole("heading", { level: 1 }).click();
  check(
    await until(() => gone.songs.includes("first-light.mp3")),
    "a song that is not there is passed over",
  );
  await gone.context.close();

  const run = await open("#/play/preset%2Ftopple-and-co");
  await run.page.locator("canvas").first().waitFor({ timeout: TIMEOUT });
  await run.page.mouse.click(5, 5);
  check(
    await until(() => run.songs.includes("topple-and-co-wind-up-waltz.mp3")),
    "Topple & Co. downloads its floor music",
  );
  check(run.errors.length === 0, `run without errors ${run.errors.join("; ")}`);
  await run.context.close();

  await crashed();

  const edit = await open("#/plans/preset%2Ftopple-and-co");
  const button = edit.page.getByRole("button", { name: "Export zip" });
  await button.waitFor({ timeout: TIMEOUT });
  const [download] = await Promise.all([edit.page.waitForEvent("download"), button.click()]);
  const zip = readFileSync(await download.path());
  const song = readFileSync(join(WEB, "audio/topple-and-co-wind-up-waltz.mp3"));
  check(zip.includes(song.subarray(0, 4096)), "an exported world has its music");
  check(edit.errors.length === 0, `editor without errors ${edit.errors.join("; ")}`);
  await edit.context.close();
} catch (error) {
  check(false, error instanceof Error ? error.message : String(error));
} finally {
  await browser.close();
  server.close();
}
process.exit(failures.length === 0 ? 0 : 1);
