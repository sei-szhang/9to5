import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  addPlayed,
  emptyProgress,
  parseProgress,
  playedText,
  totalPlayedMs,
} from "../worlds/progress";
import { countPlayed } from "./played-time";

let hidden = false;
const listeners = new Map<string, () => void>();

beforeEach(() => {
  hidden = false;
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance"] });
  vi.stubGlobal("document", {
    get visibilityState() {
      return hidden ? "hidden" : "visible";
    },
    addEventListener: (name: string, f: () => void) => listeners.set(name, f),
    removeEventListener: (name: string) => listeners.delete(name),
  });
  vi.stubGlobal("window", { addEventListener: vi.fn(), removeEventListener: vi.fn() });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("counts the time on screen, not the time the tab is hidden", () => {
  let total = 0;
  const stop = countPlayed((ms) => (total += ms));
  vi.advanceTimersByTime(20_000);
  hidden = true;
  listeners.get("visibilitychange")?.();
  vi.advanceTimersByTime(100_000);
  hidden = false;
  listeners.get("visibilitychange")?.();
  vi.advanceTimersByTime(5_000);
  stop();
  expect(total).toBe(25_000);
});

test("adds up per scenario and survives the progress file", () => {
  let p = addPlayed(emptyProgress(), "a", 3_600_000);
  p = addPlayed(addPlayed(p, "b", 2_340_000), "a", 0);
  expect(totalPlayedMs(parseProgress(JSON.stringify(p)))).toBe(5_940_000);
});

test("reads as hours and minutes", () => {
  expect(playedText(0)).toBe("–");
  expect(playedText(20_000)).toBe("0m");
  expect(playedText(2_340_000)).toBe("39m");
  expect(playedText(5 * 3_600_000 + 39 * 60_000)).toBe("5h39m");
  expect(playedText(3_600_000 + 5 * 60_000)).toBe("1h05m");
});
