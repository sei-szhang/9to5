import { describe, expect, it } from "vitest";
import { Logger } from "../core";
import { logText, logTime, type LogPort } from "./LogWindow";

const clock = { now: () => 5 };

describe("Log window text", () => {
  it("keeps lines at or above the chosen level, with real time", () => {
    const logger = new Logger(clock, 10, () => Date.UTC(2026, 11, 19, 8, 30, 0));
    logger.debug("a", "quiet");
    logger.info("a", "hello");
    logger.error("b", "boom");
    const port: LogPort = logger;
    expect(logText(port, "debug").split("\n")).toHaveLength(3);
    expect(logText(port, "warn")).toBe("2026-12-19T08:30:00.000Z ERROR [b] boom");
  });

  it("falls back to seconds since load without a wall clock", () => {
    const logger = new Logger({ now: () => 1500 }, 10);
    logger.info("a", "x");
    expect(logTime(logger.snapshot()[0]!)).toBe("1.500s");
  });
});
