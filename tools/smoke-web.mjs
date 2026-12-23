// Browser smoke test of the web version (SCR-1280): serves dist/web under /9to5/, as GitHub Pages
// does, and checks that songs are downloaded only when wanted, that a missing one does not stop
// anything, and that an exported scenario still has its music. Run after `npm run build:web`.
import { createReadStream, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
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
  args: [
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

try {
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

  const run = await open("#/play/preset%2Flaunch-week");
  await run.page.locator("canvas").first().waitFor({ timeout: TIMEOUT });
  await run.page.mouse.click(5, 5);
  check(
    await until(() => run.songs.includes("launch-week-wind-up-waltz.mp3")),
    "Launch Week downloads its floor music",
  );
  check(run.errors.length === 0, `run without errors ${run.errors.join("; ")}`);
  await run.context.close();

  const edit = await open("#/plans/preset%2Flaunch-week");
  const button = edit.page.getByRole("button", { name: "Export zip" });
  await button.waitFor({ timeout: TIMEOUT });
  const [download] = await Promise.all([edit.page.waitForEvent("download"), button.click()]);
  const zip = readFileSync(await download.path());
  const song = readFileSync(join(WEB, "audio/launch-week-wind-up-waltz.mp3"));
  check(zip.includes(song.subarray(0, 4096)), "an exported scenario has its music");
  check(edit.errors.length === 0, `editor without errors ${edit.errors.join("; ")}`);
  await edit.context.close();
} catch (error) {
  check(false, error instanceof Error ? error.message : String(error));
} finally {
  await browser.close();
  server.close();
}
process.exit(failures.length === 0 ? 0 : 1);
