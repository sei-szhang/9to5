import { describe, expect, it } from "vitest";
import { PageRecord, type RecordStore } from "./page-record";

function memory(): RecordStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
  };
}

describe("the record of a page that stops (SCR-2380)", () => {
  it("hands the log and the loading step to the next page, once", () => {
    const store = memory();
    const first = new PageRecord(store);
    expect(first.stopped).toBeUndefined();
    first.add("one");
    first.loading("Building the floor…");
    const second = new PageRecord(store);
    expect(second.stopped).toEqual({ lines: ["one"], loading: "Building the floor…" });
    second.away(true);
    expect(new PageRecord(store).stopped).toBeUndefined();
  });

  it("does not take a closed or hidden page for a crash, but does one that came back", () => {
    const store = memory();
    const page = new PageRecord(store);
    page.loading("x");
    page.away(true);
    page.away(false);
    page.loading(undefined);
    expect(new PageRecord(store).stopped).toEqual({ lines: [], loading: undefined });
  });

  it("keeps only the newest lines, each of a readable length", () => {
    const store = memory();
    const page = new PageRecord(store);
    for (let i = 0; i < 100; i += 1) page.add(`${String(i)} ${"x".repeat(1000)}`);
    const lines = new PageRecord(store).stopped?.lines ?? [];
    expect(lines).toHaveLength(60);
    expect(lines[59]).toMatch(/^99 x+$/);
    expect(lines[59]).toHaveLength(300);
  });

  it("works without a store, with a refused one and with nonsense in it", () => {
    const refused: RecordStore = {
      getItem: () => "{nonsense",
      setItem: () => {
        throw new Error("full");
      },
    };
    for (const store of [undefined, refused]) {
      const page = new PageRecord(store);
      page.add("one");
      expect(page.stopped).toBeUndefined();
    }
  });
});
