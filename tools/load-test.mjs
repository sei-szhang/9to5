// Load test (SCR-2325): plays world after world in one page at High quality, then measures each with
// every door open. Fails on a load that does not finish, a page error, an unhandled rejection, a
// graphics context left behind or memory that keeps growing. Too slow for CI: run it by hand after
// `npm run build`. Usage: npm run load-test [-- world,world [rounds]]. Env: CHROME_PATH.
// With no GPU (as in CI) frame rates are far below a real computer's: compare them, and read draw
// calls and triangles, which are the same everywhere.
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const ROOT = resolve(import.meta.dirname, "..");
const PAGE_URL = pathToFileURL(join(ROOT, "dist/9to5.html")).href;
const LOAD_TIMEOUT = 90_000;
const TIMEOUT = 30_000;
/** Heap the second round may add over the first (MB): anything more is being kept per run. */
const HEAP_GROWTH_MB = 25;

const bundled = ["story", "challenge"].flatMap((group) =>
  readdirSync(join(ROOT, "content", group), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name),
);
const worlds = process.argv[2]?.split(",") ?? bundled;
const rounds = Number(process.argv[3] ?? 2);

const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--no-sandbox",
    "--enable-precise-memory-info",
  ],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const failures = [];
page.on("pageerror", (e) => failures.push(`page error: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") failures.push(`console: ${m.text()}`);
  if (/too many active webgl contexts/i.test(m.text())) failures.push(m.text());
});
await page.addInitScript(() => {
  const { HTMLCanvasElement, PerformanceObserver } = globalThis;
  // Held weakly: a context kept here would keep its canvas, and the run behind it, in memory.
  const contexts = (globalThis.__contexts = []);
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const gl = get.call(this, type, ...rest);
    if (gl && type.startsWith("webgl") && !contexts.some((c) => c.deref() === gl))
      contexts.push(new globalThis.WeakRef(gl));
    return gl;
  };
  globalThis.__longest = 0;
  new PerformanceObserver((list) => {
    for (const e of list.getEntries())
      globalThis.__longest = Math.max(globalThis.__longest, e.duration);
  }).observe({ entryTypes: ["longtask"] });
});
const cdp = await page.context().newCDPSession(page);
await cdp.send("Performance.enable");

async function heapMb() {
  await cdp.send("HeapProfiler.collectGarbage");
  const { metrics } = await cdp.send("Performance.getMetrics");
  return metrics.find((m) => m.name === "JSHeapUsedSize").value / 1e6;
}

/** Frames a second over two seconds, with the draw counts of the last. */
const measure = () =>
  page.evaluate(
    () =>
      new Promise((done) => {
        let frames = 0;
        const from = performance.now();
        const tick = () => {
          frames += 1;
          const ms = performance.now() - from;
          if (ms < 2000) {
            globalThis.requestAnimationFrame(tick);
          } else {
            const s = globalThis.__nineToFiveE2E.renderStats();
            done({ fps: (frames * 1000) / ms, calls: s.drawCalls, triangles: s.triangles });
          }
        };
        globalThis.requestAnimationFrame(tick);
      }),
  );

async function play(world) {
  await page.evaluate((w) => {
    globalThis.__longest = 0;
    globalThis.location.hash = `#/play/${encodeURIComponent(`preset/${w}`)}`;
  }, world);
  const from = Date.now();
  await page.waitForFunction(
    () => globalThis.__nineToFiveE2E && !globalThis.document.querySelector(".play__loading"),
    null,
    { timeout: LOAD_TIMEOUT },
  );
  const load = Date.now() - from;
  // Close the start-of-run popup; the key press also starts the sound.
  await page.waitForTimeout(800);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  // The first run on a device also shows the basic controls, over the whole screen.
  const controls = page.getByRole("dialog", { name: "Basic controls" });
  if (await controls.isVisible()) {
    await page.keyboard.press("Escape");
    await controls.waitFor({ state: "hidden", timeout: TIMEOUT });
  }
  return { load, longest: await page.evaluate(() => Math.round(globalThis.__longest)) };
}

async function leave() {
  await page.keyboard.press("KeyX");
  const exit = page.getByRole("alertdialog", { name: "Exit?" });
  await exit.getByRole("button", { name: "Exit" }).click({ timeout: TIMEOUT });
  await page.locator("tr").first().waitFor({ timeout: TIMEOUT });
  const live = await page.evaluate(
    () => globalThis.__contexts.filter((c) => c.deref()?.isContextLost() === false).length,
  );
  if (live > 0) failures.push(`${String(live)} graphics contexts still held after Exit`);
}

const show = (m) =>
  `${m.fps.toFixed(1).padStart(5)} fps ${String(m.calls).padStart(5)} calls ` +
  `${String(Math.round(m.triangles / 1000)).padStart(5)}k tris`;

try {
  await page.goto(PAGE_URL);
  await page.getByRole("button", { name: /to start$/ }).click();
  await page.locator('a[href="#/play"]').first().waitFor({ timeout: TIMEOUT });

  console.log(`Load and exit, ${String(rounds)} rounds of ${String(worlds.length)} worlds`);
  const heap = [];
  for (let round = 1; round <= rounds; round += 1) {
    for (const world of worlds) {
      const { load, longest } = await play(world);
      await leave();
      console.log(
        `${String(round)} ${world.padEnd(20)} loaded in ${String(load)} ms, longest stall ${String(longest)} ms`,
      );
    }
    heap.push(await heapMb());
    console.log(`Heap after round ${String(round)}: ${heap.at(-1).toFixed(0)} MB`);
  }
  if (heap.length > 1 && heap.at(-1) - heap[0] > HEAP_GROWTH_MB)
    failures.push(
      `the heap grew from ${heap[0].toFixed(0)} to ${heap.at(-1).toFixed(0)} MB over the rounds`,
    );

  console.log("\nStart floor, doors shut and then every door open");
  for (const world of worlds) {
    await play(world);
    for (const view of ["above", "first person"]) {
      if (view === "first person")
        await page.getByRole("button", { name: "First-person view" }).click();
      await page.waitForTimeout(500);
      const shut = await measure();
      const doors = await page.evaluate(() => globalThis.__nineToFiveE2E.openAllDoors());
      await page.waitForTimeout(500);
      const open = await measure();
      console.log(
        `${world.padEnd(20)} ${view.padEnd(12)} shut ${show(shut)} | ${String(doors)} open ${show(open)}`,
      );
    }
    await leave();
  }
} catch (error) {
  failures.push(String(error));
}
await browser.close();
if (failures.length > 0) {
  console.error(`\nLoad test failed:\n${[...new Set(failures)].join("\n")}`);
  process.exit(1);
}
console.log("\nLoad test passed.");
