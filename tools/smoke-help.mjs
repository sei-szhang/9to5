/**
 * Smoke: in-game help (SCR-2480). A run starts with the basic controls; the first EP, earned by
 * walking into a new room, stops the clock under a help dialog; its switch turns help off, and
 * then the next run starts without the controls.
 */

/** Starts the Full World Test as Alice and closes the welcome popup. */
async function startRun(page, pageUrl) {
  await page.goto("about:blank");
  await page.goto(`${pageUrl}#/play`);
  await page.getByRole("button", { name: "Tutorial", exact: true }).click();
  const row = page.locator("tr", { hasText: "Full World Test" }).first();
  await row.getByRole("link", { name: "Play" }).click();
  const picker = page.getByRole("dialog", { name: "Full World Test" });
  await picker.getByRole("radio", { name: /Analyst/ }).check();
  await picker.locator("label", { hasText: "Alice" }).click();
  await picker.getByRole("button", { name: "Start as Alice" }).click();
  const intro = page.getByRole("dialog", { name: "Welcome" });
  await intro.waitFor();
  await page.keyboard.press("Escape");
  await intro.waitFor({ state: "detached" });
}

export async function smokeHelp(browser, pageUrl, errors, timeout) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  page.setDefaultTimeout(timeout);
  page.on("pageerror", (e) => errors.push(`help: pageerror: ${e.message}`));
  const clock = () => page.locator(".play__clock").innerText();
  try {
    await page.goto(pageUrl);
    await page.getByRole("button", { name: /to start$/ }).click();
    await startRun(page, pageUrl);
    const controls = page.getByRole("dialog", { name: "Basic controls" });
    await controls.getByRole("switch", { name: "Show in-game help" }).waitFor();
    await controls.click({ position: { x: 5, y: 5 } });
    await controls.waitFor({ state: "detached" });

    // Into a room not seen yet.
    const spot = await page.evaluate(() =>
      globalThis.__nineToFiveE2E.spots().find((s) => s.id === "mira-at-office"),
    );
    await page.evaluate((s) => globalThis.__nineToFiveE2E.walkTo(s.approach), spot);
    const help = page.getByTestId("game-help");
    await help.waitFor();
    const frozen = await clock();
    await page.waitForTimeout(1500);
    if ((await clock()) !== frozen) throw new Error("the clock ran under a help dialog");
    if ((await help.getAttribute("aria-label")) !== "EP (experience points)")
      throw new Error("the first help dialog is not about EP");
    await help.getByText("Show in-game help").click();
    await help.getByRole("button", { name: "OK" }).click();
    await help.waitFor({ state: "detached" });

    // The setting is kept: no controls as the next run starts.
    await startRun(page, pageUrl);
    await page.waitForTimeout(1500);
    if ((await controls.count()) > 0) throw new Error("the controls showed with help off");
    console.log("ok  in-game help");
  } catch (e) {
    errors.push(`help: ${e instanceof Error ? e.message.split("\n")[0] : String(e)}`);
  }
  await context.close();
}
