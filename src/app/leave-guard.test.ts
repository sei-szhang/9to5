import { describe, expect, it } from "vitest";
import { NavGuard } from "./leave-guard";

function setup(dirty: boolean, answer: boolean) {
  const calls: string[] = [];
  const guard = new NavGuard("#/plans/a");
  guard.set({
    dirty: () => dirty,
    confirm: () => {
      calls.push("confirm");
      return Promise.resolve(answer);
    },
  });
  const io = {
    restore: (h: string, push: boolean) => calls.push(`${push ? "push" : "restore"} ${h}`),
    go: (h: string) => calls.push(`go ${h}`),
    back: () => calls.push("back"),
  };
  return { guard, io, calls };
}

describe("leaving with unsaved edits (SCR-054)", () => {
  it("lets a clean screen go", () => {
    const { guard, io, calls } = setup(false, true);
    expect(guard.onChange("#/", io)).toBe(true);
    expect(calls).toEqual([]);
  });

  it("puts the old page back and asks; Stay changes nothing", async () => {
    const { guard, io, calls } = setup(true, false);
    expect(guard.onChange("#/", io)).toBe(false);
    await Promise.resolve();
    await Promise.resolve();
    expect(calls).toEqual(["restore #/plans/a", "confirm"]);
  });

  it("goes on to the new page when the person leaves", async () => {
    const { guard, io, calls } = setup(true, true);
    guard.onChange("#/play", io);
    await new Promise((r) => setTimeout(r, 0));
    expect(calls).toEqual(["restore #/plans/a", "confirm", "go #/play"]);
    expect(guard.onChange("#/play", io)).toBe(true);
  });

  it("keeps the history of a run: pushes the page back, and goes back to leave", async () => {
    const { guard, io, calls } = setup(true, true);
    guard.set({ dirty: () => true, confirm: () => Promise.resolve(true), keepHistory: true });
    guard.onChange("#/play", io);
    await new Promise((r) => setTimeout(r, 0));
    expect(calls).toEqual(["push #/plans/a", "back"]);
  });

  it("asks only once while the question is open", () => {
    const { guard, io, calls } = setup(true, false);
    guard.onChange("#/", io);
    guard.onChange("#/", io);
    expect(calls.filter((c) => c === "confirm")).toHaveLength(1);
  });
});
