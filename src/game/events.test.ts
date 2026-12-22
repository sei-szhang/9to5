import { describe, expect, it, vi } from "vitest";
import { EventLog, eventTab } from "./events";

describe("EventLog", () => {
  it("keeps events in order with their game time and tells listeners", () => {
    let clock: number | undefined = 540;
    const log = new EventLog(() => clock);
    const seen = vi.fn();
    const off = log.subscribe(seen);
    log.add("mail", "New mail: Hello");
    clock = undefined;
    log.add("info", "Saved");
    expect(log.entries.map((e) => [e.id, e.kind, e.minute])).toEqual([
      [1, "mail", 540],
      [2, "info", undefined],
    ]);
    expect(seen).toHaveBeenCalledTimes(2);
    off();
    log.add("reward", "x");
    expect(seen).toHaveBeenCalledTimes(2);
  });

  it("lists mail under Notifications and results under Updates", () => {
    expect((["mail", "reward", "info"] as const).map(eventTab)).toEqual([
      "notifications",
      "updates",
      "updates",
    ]);
  });
});
