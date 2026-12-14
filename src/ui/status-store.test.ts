import { describe, expect, it } from "vitest";
import { StatusStore } from "./status-store";

/** Collects scheduled callbacks so the test controls when they fire. */
function fakeTimers() {
  const pending: { fn: () => void; ms: number }[] = [];
  return {
    pending,
    timers: {
      setTimeout: (fn: () => void, ms: number) => {
        pending.push({ fn, ms });
        return pending.length;
      },
    },
  };
}

describe("StatusStore (FR-APP-04)", () => {
  it("shows toasts and dismisses them on schedule; errors stay longer", () => {
    const { pending, timers } = fakeTimers();
    const store = new StatusStore({ toastMs: 100, errorToastMs: 500 }, timers);
    store.notify("success", "Saved settings");
    store.notify("error", "Could not reach the endpoint");
    expect(store.toasts.value.map((t) => t.text)).toEqual([
      "Saved settings",
      "Could not reach the endpoint",
    ]);
    expect(pending.map((p) => p.ms)).toEqual([100, 500]);
    pending[0]!.fn();
    expect(store.toasts.value.map((t) => t.kind)).toEqual(["error"]);
  });

  it("dismisses a toast by id", () => {
    const store = new StatusStore({ toastMs: 1, errorToastMs: 1 }, fakeTimers().timers);
    const id = store.notify("info", "x");
    store.dismiss(id);
    expect(store.toasts.value).toEqual([]);
  });

  it("tracks task progress until done", () => {
    const store = new StatusStore({ toastMs: 1, errorToastMs: 1 }, fakeTimers().timers);
    const task = store.startTask("Probing capabilities");
    expect(store.tasks.value[0]).toMatchObject({
      label: "Probing capabilities",
      progress: undefined,
    });
    task.update(0.5, "Probing workers");
    expect(store.tasks.value[0]).toMatchObject({ label: "Probing workers", progress: 0.5 });
    task.update(0.75);
    expect(store.tasks.value[0]).toMatchObject({ label: "Probing workers", progress: 0.75 });
    task.done();
    expect(store.tasks.value).toEqual([]);
  });
});
