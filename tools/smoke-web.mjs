// Browser smoke test of the hosted version (SCR-1280, SCR-2550): serves dist/web under /9to5/, as
// GitHub Pages does, and checks that worlds and songs are downloaded only when wanted, that a
// download that fails is tried again and then says so, that a missing song does not stop anything,
// and that an exported world still has its music. The browser blocks sound before a click, as a
// desktop browser does, and the single file is checked for that too (SCR-1320). Run after
// `npm run build` and `npm run build:web`.
import { createReadStream, readdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const WEB = join(fileURLToPath(new URL("..", import.meta.url)), "dist/web");
const TIMEOUT = 30_000;

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".glb": "model/gltf-binary",
};

const server = createServer((request, response) => {
  const path = decodeURIComponent((request.url ?? "").split("?")[0]);
  const rel = path === "/9to5/" ? "index.html" : /^\/9to5\/(.+)$/.exec(path)?.[1];
  try {
    const file = normalize(join(WEB, rel));
    if (!file.startsWith(WEB)) throw new Error("outside the site");
    response.writeHead(200, {
      "content-type": TYPES[extname(file)] ?? "application/octet-stream",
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

/** A file's name without the hash of its content: `clock-in-0123456789.mp3` is `clock-in.mp3`. */
const plain = (url) =>
  url
    .split("#")[0]
    .split("/")
    .pop()
    .replace(/-[0-9a-f]{10}(?=\.\w+$)/, "");

/** A new page that records what it downloads and its errors. `broken` names files that fail. */
async function open(hash = "", broken = () => false) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const asked = [];
  const songs = [];
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    // A file made to fail logs its own 404; everything else is a fault, a CSP refusal included.
    if (m.type() === "error" && !/status of 404/.test(m.text())) errors.push(m.text());
  });
  await page.route("**/assets/*", (route) => {
    const name = plain(route.request().url());
    asked.push(name);
    // Effects are sounds too; the songs are the long ones.
    if (name.endsWith(".mp3") && !/^(sfx|hello)-/.test(name)) songs.push(name);
    return broken(name) ? route.fulfill({ status: 404 }) : route.continue();
  });
  await page.goto(`${url}${hash}`);
  return { page, asked, songs, errors, context };
}

const worldsOf = (asked) => asked.filter((name) => name.startsWith("world-"));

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

  const lobby = await open("#/play");
  await lobby.page.getByRole("link", { name: "Play" }).first().waitFor({ timeout: TIMEOUT });
  await lobby.page.waitForTimeout(1000);
  check(worldsOf(lobby.asked).length === 0, "the Play list downloads no world");
  await lobby.page.getByRole("link", { name: "Play" }).first().click();
  await lobby.page.getByRole("dialog").waitFor({ timeout: TIMEOUT });
  check(
    worldsOf(lobby.asked).length === 1,
    `picking a world downloads it alone (${worldsOf(lobby.asked).join(", ")})`,
  );
  check(lobby.errors.length === 0, `Play list without errors ${lobby.errors.join("; ")}`);
  await lobby.context.close();

  let failed = 0;
  const flaky = await open("#/play/preset%2Ftopple-and-co", (name) => {
    if (name !== "world-topple-and-co.json" || failed >= 2) return false;
    failed += 1;
    return true;
  });
  await flaky.page.locator("canvas").first().waitFor({ timeout: TIMEOUT });
  check(failed === 2, "a download that fails is tried again");
  await flaky.context.close();

  let down = true;
  const dead = await open("#/play/preset%2Ftopple-and-co", (name) => down && /^world-/.test(name));
  await dead.page.getByText(/Download failed/).waitFor({ timeout: TIMEOUT });
  check(true, "a world that cannot be downloaded says so");
  down = false;
  await dead.page.reload();
  await dead.page.locator("canvas").first().waitFor({ timeout: TIMEOUT });
  check(true, "and loads after a reload");
  await dead.context.close();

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

  // The Studio lists every world's sounds and downloads one only when it is played (SCR-2611).
  const studio = await open("#/studio");
  const waltzRow = studio.page.getByRole("button", { name: "Play Wind-up Waltz" });
  await waltzRow.waitFor({ timeout: TIMEOUT });
  await studio.page.waitForTimeout(1000);
  const heard = () => studio.asked.filter((name) => name.endsWith(".mp3"));
  check(heard().length === 0, `the Studio lists without loading a sound ${heard().join(", ")}`);
  check(worldsOf(studio.asked).length === 0, "the Studio downloads no world");
  await waltzRow.click();
  check(
    await until(() => heard().join() === "topple-and-co-wind-up-waltz.mp3"),
    "playing a sound loads that one only",
  );
  await studio.page.getByRole("link", { name: "Inspect Topple & Co." }).first().click();
  await studio.page.getByTestId("audio-bank-preview").waitFor({ timeout: TIMEOUT });
  check(true, "its link opens the world's Audio preview");
  check(studio.errors.length === 0, `Studio without errors ${studio.errors.join("; ")}`);
  await studio.context.close();

  const edit = await open("#/plans/preset%2Ftopple-and-co");
  const button = edit.page.getByRole("button", { name: "Export zip" });
  await button.waitFor({ timeout: TIMEOUT });
  const [download] = await Promise.all([edit.page.waitForEvent("download"), button.click()]);
  const zip = readFileSync(await download.path());
  const waltz = readdirSync(join(WEB, "assets")).find(
    (name) => plain(name) === "topple-and-co-wind-up-waltz.mp3",
  );
  const song = readFileSync(join(WEB, "assets", waltz));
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
