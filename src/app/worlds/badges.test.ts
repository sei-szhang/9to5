import { describe, expect, it } from "vitest";
import type { WorldSummary } from "./analyze";
import { bundledSummaries } from "./bundled";
import { DEFAULT_FILTER, easiestStoryFirst, filterRows, rowBadge, worldBadge } from "./badges";
import { emptyProgress, markPlayed, parseProgress, resetScores } from "./progress";
import { pickRandomPlay } from "../play/random-play";

const row = (
  id: string,
  source: WorldSummary["source"],
  modified?: string,
  shelf: "tutorial" | "story" | "challenge" = "tutorial",
): WorldSummary =>
  ({
    id,
    source,
    shelf,
    scenarios: [{ id: "v", name: "V" }],
    meta: modified ? { modified } : {},
  }) as unknown as WorldSummary;

describe("New and Updated badges", () => {
  it("never played is new", () => {
    expect(worldBadge("2026-12-21", undefined)).toBe("new");
    expect(worldBadge(undefined, undefined)).toBe("new");
  });
  it("updated after the last play is updated; same day or earlier is not", () => {
    const played = "2026-12-21T10:00:00.000Z";
    expect(worldBadge("2026-12-22", played)).toBe("updated");
    expect(worldBadge("2026-12-21", played)).toBeUndefined(); // midnight, before the run
    expect(worldBadge("2026-12-01", played)).toBeUndefined();
    expect(worldBadge(undefined, played)).toBeUndefined();
  });
  it("a same-day change after the last run shows as updated", () => {
    const played = "2026-12-21T10:00:00.000Z";
    expect(worldBadge("2026-12-21T10:00:01.000Z", played)).toBe("updated");
    expect(worldBadge("2026-12-21T09:59:59.000Z", played)).toBeUndefined();
    expect(worldBadge("2026-12-21T10:00:00.000Z", played)).toBeUndefined();
  });
  it("a row never played is badged new", () => {
    expect(rowBadge(row("p", "preset", "2026-12-21"), undefined)).toBe("new");
  });
  it("last played is stored with progress and survives resets", () => {
    const p = markPlayed(emptyProgress(), "2026-12-21T10:00:00.000Z");
    expect(parseProgress(JSON.stringify(p)).lastPlayed).toBe("2026-12-21T10:00:00.000Z");
    expect(resetScores(p).lastPlayed).toBe("2026-12-21T10:00:00.000Z");
    expect(
      parseProgress(JSON.stringify({ version: 1, ep: 0, best: {} })).lastPlayed,
    ).toBeUndefined();
  });
});

describe("source filters and Random play", () => {
  const rows = [
    row("preset/a", "preset"),
    row("preset/b", "preset", undefined, "story"),
    row("preset/c", "preset", undefined, "challenge"),
    row("user/c", "user", undefined, "story"),
    row("user/d", "user"),
  ];
  const ids = (f: Parameters<typeof filterRows>[1]): string[] =>
    filterRows(rows, f).map((r) => r.id);
  it("splits built-in worlds into test and story; everything else is yours", () => {
    expect(ids("all")).toHaveLength(5);
    expect(ids("tutorial")).toEqual(["preset/a"]);
    expect(ids("story")).toEqual(["preset/b"]);
    expect(ids("challenge")).toEqual(["preset/c"]);
    expect(ids("user")).toEqual(["user/c", "user/d"]);
    expect(DEFAULT_FILTER).toBe("story");
  });
  it("Random play draws only from the filtered rows", () => {
    for (const roll of [0, 0.5, 0.99]) {
      expect(pickRandomPlay(filterRows(rows, "user"), () => roll)?.row.id).not.toMatch(/^preset/);
      expect(pickRandomPlay(filterRows(rows, "story"), () => roll)?.row.id).toBe("preset/b");
    }
    expect(pickRandomPlay([])).toBeUndefined();
  });
});

it("story worlds go from the lowest total difficulty up, others keeping their places", () => {
  const order = easiestStoryFirst(bundledSummaries());
  const story = order.filter((r) => r.shelf === "story");
  expect(story[0]?.name).toBe("Topple & Co.");
  const totals = story.map((r) => r.difficulty);
  expect(totals).toEqual([...totals].sort((a, b) => a - b));
  const others = (rows: typeof order) => rows.map((r) => (r.shelf === "story" ? "story" : r.id));
  expect(others(order)).toEqual(others(bundledSummaries()));
});
