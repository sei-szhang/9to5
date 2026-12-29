// Game speed part of the smoke test (SCR-1230): starts a run, picks Very fast and reads how fast its
// clock goes, then picks Normal and reads it again. It runs the built game, so anything between the
// setting and the simulation is covered.

/** How long each clock reading lasts, in milliseconds. */
const SAMPLE_MS = 4000;
/** Very fast is 1.4 times Normal; the margin covers the clock's whole seconds and late redraws. */
const MIN_RATIO = 1.2;
/**
 * The most real time the game counts for one frame at Normal speed or faster: its step limit
 * (`maxStepsPerFrame / tickHz` in src/sim/config.ts).
 */
const MAX_FRAME_S = 5 / 30;

async function pickSpeed(settings, step) {
  await settings.getByRole("tab", { name: "Game" }).click();
  await settings.getByRole("slider").fill(String(step));
  await settings.getByRole("button", { name: "Save settings" }).click();
  await settings.getByRole("button", { name: "Save settings", disabled: true }).waitFor();
}

/** Opens the run's Settings, saves the speed step and closes. */
async function setSpeed(page, step) {
  await page.keyboard.press("KeyG");
  const settings = page.getByRole("dialog", { name: "Settings" });
  await pickSpeed(settings, step);
  await settings.getByRole("button", { name: "Close", exact: true }).click();
  await settings.waitFor({ state: "detached" });
}

/**
 * Game seconds the clock advances per second the game counts. A slow machine draws few frames and
 * the game counts only part of each long one, so real seconds would measure the machine.
 */
async function clockRate(page) {
  // The clock comes with the first frame.
  await page.locator(".play__clock-time").waitFor();
  return page.evaluate(
    ([ms, maxFrameS]) => {
      const read = () => {
        const text = globalThis.document.querySelector(".play__clock-time").textContent;
        const [, h, m, s, half] = /(\d+):(\d+):(\d+) (AM|PM)/.exec(text);
        const hour = (Number(h) % 12) + (half === "PM" ? 12 : 0);
        return hour * 3600 + Number(m) * 60 + Number(s);
      };
      return new Promise((done) => {
        let start, last, from;
        let counted = 0;
        const frame = (now) => {
          if (start === undefined) {
            start = now;
            from = read();
          } else counted += Math.min((now - last) / 1000, maxFrameS);
          last = now;
          if (now - start < ms) globalThis.requestAnimationFrame(frame);
          else done((read() - from) / counted);
        };
        globalThis.requestAnimationFrame(frame);
      });
    },
    [SAMPLE_MS, MAX_FRAME_S],
  );
}

export async function smokeSpeed(browser, pageUrl, errors, timeout) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(timeout);
  page.on("pageerror", (e) => errors.push(`speed: pageerror: ${e.message}`));
  try {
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
    const controls = page.getByRole("dialog", { name: "Basic controls" });
    // No help dialog may stop the clock being measured.
    await controls.getByText("Show in-game help").click();
    await controls.click({ position: { x: 5, y: 5 } });
    await setSpeed(page, 4);
    const veryFast = await clockRate(page);

    await setSpeed(page, 2);
    const normal = await clockRate(page);

    const rates = `Very fast ${veryFast.toFixed(0)}, Normal ${normal.toFixed(0)} game s per s`;
    if (veryFast < normal * MIN_RATIO) errors.push(`speed: the setting has no effect: ${rates}`);
    else console.log(`ok  game speed (${rates})`);
  } catch (e) {
    errors.push(`speed: ${e instanceof Error ? e.message.split("\n")[0] : String(e)}`);
  }
  await page.close();
}
