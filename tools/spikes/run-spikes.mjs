// Runs spikes SP-1..SP-4 against dist/9to5.html from file:// in Chrome and writes
// test-output/spikes.json. Usage: npm run spikes  (env CHROME_PATH overrides the browser).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { networkInterfaces, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { startMockLlm } from "./mock-llm.mjs";

const ROOT = resolve(import.meta.dirname, "../..");
const PAGE_URL = pathToFileURL(join(ROOT, "dist/9to5.html")).href;
const OUT_DIR = join(ROOT, "test-output");
const LAUNCH = {
  headless: true,
  ...(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" }),
  args: process.getuid?.() === 0 ? ["--no-sandbox"] : [],
};

/** Opens the app in a context, recording console errors and non-local requests. */
async function openApp(context, { blockNetwork }) {
  const page = await context.newPage();
  const log = { consoleErrors: [], networkRequests: [] };
  page.on("console", (m) => {
    if (m.type() === "error") log.consoleErrors.push(m.text());
  });
  page.on("pageerror", (e) => log.consoleErrors.push(String(e)));
  context.on("request", (r) => {
    if (!/^(file|data|blob):/.test(r.url())) log.networkRequests.push(r.url());
  });
  // Routing only when blocking: Playwright interception answers CORS preflights itself,
  // which would hide exactly what SP-3 measures.
  if (blockNetwork) {
    await context.route(/^(?!file:|data:|blob:)/, (route) => route.abort());
  }
  await page.goto(PAGE_URL);
  await page.waitForFunction(() => globalThis.__nineToFiveDiagnostics !== undefined);
  return { page, log };
}

const runSpike = (page, id, options) =>
  page.evaluate(([i, o]) => globalThis.__nineToFiveDiagnostics.run(i, o), [id, options]);

async function sp1() {
  const browser = await chromium.launch(LAUNCH);
  const context = await browser.newContext();
  await context.setOffline(true);
  const { page, log } = await openApp(context, { blockNetwork: true });
  const result = await runSpike(page, "sp1");
  await browser.close();
  return { ...result, offline: true, ...log };
}

async function sp2() {
  const profile = mkdtempSync(join(tmpdir(), "9to5-sp2-"));
  const session = async (options) => {
    const context = await chromium.launchPersistentContext(profile, LAUNCH);
    const { page } = await openApp(context, { blockNetwork: true });
    const result = await runSpike(page, "sp2", options);
    await context.close();
    return result;
  };
  const first = await session({ reset: true });
  const second = await session({});
  rmSync(profile, { recursive: true, force: true });
  return { ...second, firstSession: first.summary, browserRestarted: true };
}

/** Saves LLM settings through the Settings form, then runs SP-3. */
async function sp3Case(name, mockOptions) {
  const mock = await startMockLlm(mockOptions);
  const browser = await chromium.launch(LAUNCH);
  const context = await browser.newContext();
  const { page } = await openApp(context, { blockNetwork: false });
  await page.goto(`${PAGE_URL}#/settings`);
  await page.fill("#llm-endpoint", mock.url);
  await page.fill("#llm-model", "spike-model");
  await page.fill("#llm-key", "sk-spike");
  await page.getByRole("button", { name: "Save settings" }).click();
  await page.getByText("Settings saved.").waitFor();
  const result = await runSpike(page, "sp3");
  const keyLeaked = (await page.locator("body").innerText()).includes("sk-spike");
  await browser.close();
  await mock.close();
  return {
    case: name,
    endpoint: mock.url,
    ...result,
    serverSaw: mock.requests,
    apiKeyVisibleInPage: keyLeaked,
  };
}

function externalIPv4() {
  for (const list of Object.values(networkInterfaces())) {
    for (const a of list ?? []) if (a.family === "IPv4" && !a.internal) return a.address;
  }
  return undefined;
}

async function sp3() {
  const cases = [
    await sp3Case("loopback, CORS enabled", { cors: true }),
    await sp3Case("loopback, no CORS headers", { cors: false }),
  ];
  const lan = externalIPv4();
  if (lan)
    cases.push(await sp3Case(`non-loopback IP ${lan}, CORS enabled`, { host: lan, cors: true }));
  return cases;
}

async function sp4() {
  const browser = await chromium.launch(LAUNCH);
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const { page } = await openApp(context, { blockNetwork: true });
  const result = await runSpike(page, "sp4");
  await browser.close();
  return result;
}

async function sp5() {
  const browser = await chromium.launch(LAUNCH);
  const context = await browser.newContext();
  await context.setOffline(true);
  const { page, log } = await openApp(context, { blockNetwork: true });
  const result = await runSpike(page, "sp5");
  await browser.close();
  return { ...result, offline: true, ...log };
}

mkdirSync(OUT_DIR, { recursive: true });
const browser = await chromium.launch(LAUNCH);
const chromeVersion = browser.version();
await browser.close();
const results = {
  chromeVersion,
  page: PAGE_URL,
  sp1: await sp1(),
  sp2: await sp2(),
  sp3: await sp3(),
  sp4: await sp4(),
  sp5: await sp5(),
};
writeFileSync(join(OUT_DIR, "spikes.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
