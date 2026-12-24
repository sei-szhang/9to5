import { describe, expect, it } from "vitest";
import { dismissPopover, holdPopover } from "./popover";

describe("popovers and Esc", () => {
  it("puts away the latest one first, and nothing when none is open", () => {
    const gone: string[] = [];
    holdPopover(() => gone.push("a"));
    const drop = holdPopover(() => gone.push("b"));
    holdPopover(() => gone.push("c"));
    drop();
    expect(dismissPopover()).toBe(true);
    expect(dismissPopover()).toBe(true);
    expect(dismissPopover()).toBe(false);
    expect(gone).toEqual(["c", "a"]);
  });
});
