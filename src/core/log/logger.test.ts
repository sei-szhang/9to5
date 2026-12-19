import { describe, expect, it, vi } from "vitest";
import { Logger } from "./logger";

/** Manual clock for deterministic timestamps. */
function manualClock(start = 0): { now: () => number; advance: (ms: number) => void } {
  let t = start;
  return { now: () => t, advance: (ms) => (t += ms) };
}

describe("Logger (doc 02 §8)", () => {
  it("records level, source, message and clock time", () => {
    const clock = manualClock(100);
    const logger = new Logger(clock, 10);
    logger.info("app", "started");
    clock.advance(5);
    logger.warn("storage", "quota low");
    expect(logger.snapshot()).toEqual([
      { seq: 1, atMs: 100, level: "info", source: "app", message: "started" },
      { seq: 2, atMs: 105, level: "warn", source: "storage", message: "quota low" },
    ]);
  });

  it("keeps only the newest entries in the ring buffer", () => {
    const logger = new Logger(manualClock(), 3);
    for (let i = 1; i <= 5; i += 1) logger.debug("t", `m${i}`);
    expect(logger.snapshot().map((e) => e.message)).toEqual(["m3", "m4", "m5"]);
  });

  it("NFR-SEC-02 redacts registered secrets", () => {
    const logger = new Logger(manualClock(), 10);
    logger.addSecret("sk-secret-123");
    logger.error("llm", "auth failed for key sk-secret-123 at sk-secret-123");
    expect(logger.snapshot()[0]?.message).toBe("auth failed for key [redacted] at [redacted]");
    logger.clearSecrets();
    logger.info("llm", "sk-secret-123");
    expect(logger.snapshot()[1]?.message).toBe("sk-secret-123");
  });

  it("ignores secrets too short to redact safely", () => {
    const logger = new Logger(manualClock(), 10);
    logger.addSecret("a");
    logger.info("x", "a banana");
    expect(logger.snapshot()[0]?.message).toBe("a banana");
  });

  it("notifies subscribers until they unsubscribe", () => {
    const logger = new Logger(manualClock(), 10);
    const listener = vi.fn();
    const unsubscribe = logger.subscribe(listener);
    logger.info("a", "one");
    unsubscribe();
    logger.info("a", "two");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("exports plain text", () => {
    const logger = new Logger(manualClock(42), 10);
    logger.error("app", "boom");
    expect(logger.exportText()).toBe("      42 ERROR [app] boom");
  });

  it("records real time and exports it as an ISO timestamp", () => {
    const logger = new Logger(manualClock(1), 10, () => Date.UTC(2026, 11, 19, 12, 0, 0));
    logger.warn("app", "late");
    expect(logger.snapshot()[0]?.atWallMs).toBe(Date.UTC(2026, 11, 19, 12, 0, 0));
    expect(logger.exportText()).toBe("2026-12-19T12:00:00.000Z WARN  [app] late");
  });
});
