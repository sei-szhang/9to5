import { describe, expect, it, vi } from "vitest";
import { EventBus, type CoreEvents } from "./index";

describe("EventBus (FR-EXT-02)", () => {
  it("delivers typed events in subscription order and unsubscribes", () => {
    const bus = new EventBus<CoreEvents>();
    const order: string[] = [];
    const off = bus.on("FloorChanged", (e) => order.push(`a:${e.to}`));
    bus.on("FloorChanged", (e) => order.push(`b:${e.to}`));
    bus.emit("FloorChanged", { from: "f1", to: "f2", via: "stair-a" });
    off();
    bus.emit("FloorChanged", { from: "f2", to: "f1", via: "elevator-1" });
    expect(order).toEqual(["a:f2", "b:f2", "b:f1"]);
    expect(bus.listenerCount("FloorChanged")).toBe(1);
  });

  it("supports once and ignores unknown removals", () => {
    const bus = new EventBus<CoreEvents>();
    const handler = vi.fn();
    bus.once("RoomEntered", handler);
    bus.emit("RoomEntered", { floorId: "f1", roomId: "r1", position: [0, 0] });
    bus.emit("RoomEntered", { floorId: "f1", roomId: undefined, position: [0, 0] });
    expect(handler).toHaveBeenCalledTimes(1);
    bus.off("PlayerInteracted", handler);
    expect(bus.listenerCount("PlayerInteracted")).toBe(0);
  });

  it("isolates failing handlers when an error sink is given", () => {
    const errors: string[] = [];
    const bus = new EventBus<CoreEvents>((name) => errors.push(name));
    const after = vi.fn();
    bus.on("PlayerInteracted", () => {
      throw new Error("boom");
    });
    bus.on("PlayerInteracted", after);
    bus.emit("PlayerInteracted", { kind: "connector", ref: "stair-a", floorId: "f1" });
    expect(errors).toEqual(["PlayerInteracted"]);
    expect(after).toHaveBeenCalled();
  });

  it("rethrows by default", () => {
    const bus = new EventBus<CoreEvents>();
    bus.on("PlayerInteracted", () => {
      throw new Error("boom");
    });
    expect(() => {
      bus.emit("PlayerInteracted", { kind: "x", ref: "y", floorId: "f1" });
    }).toThrow("boom");
  });
});
