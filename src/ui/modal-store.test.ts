import { describe, expect, it } from "vitest";
import { ModalStore } from "./modal-store";

describe("ModalStore (FR-EXT-06)", () => {
  it("stacks modals and resolves each with its close value", async () => {
    const store = new ModalStore();
    const first = store.open<string>({ title: "A", render: () => null });
    const second = store.open<boolean>({ title: "B", render: () => null });
    expect(store.modals.value.map((m) => m.spec.title)).toEqual(["A", "B"]);
    store.modals.value[1]!.close(true);
    store.modals.value[0]!.close("done");
    await expect(second).resolves.toBe(true);
    await expect(first).resolves.toBe("done");
    expect(store.modals.value).toEqual([]);
  });
});
