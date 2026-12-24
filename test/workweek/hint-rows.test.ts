import { describe, expect, it } from "vitest";
import { stepTaskIds } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";
import { testWorld } from "../helpers/test-world";

describe("the task rows a hint is about (SCR-1563)", () => {
  const { run } = new Playtest(testWorld("test-objectives", "nia"));

  it("names the task of a step that does one", () => {
    expect(stepTaskIds(run, { kind: "play", attemptId: "a" })).toEqual(["a"]);
    expect(stepTaskIds(run, { kind: "object", placementId: "p", attemptId: "b" })).toEqual(["b"]);
    const room = { floorId: "f", spaceId: "s" };
    expect(
      stepTaskIds(run, { kind: "room", room, action: { type: "deliver", attemptId: "c" } }),
    ).toEqual(["c"]);
  });

  it("names an offer to accept, and its task in an epic's rows", () => {
    const offer = [...run.offers.values()][0];
    expect(offer).toBeDefined();
    if (!offer) return;
    const ids = stepTaskIds(run, {
      kind: "computer",
      action: { type: "accept", offerId: offer.id },
    });
    expect(ids).toEqual([offer.id, offer.task.id]);
  });

  it("names none for a step without a row", () => {
    expect(
      stepTaskIds(run, {
        kind: "colleague",
        colleagueId: "x",
        action: { type: "talk", choiceId: "y" },
      }),
    ).toEqual([]);
    expect(stepTaskIds(run, { kind: "day-over" })).toEqual([]);
  });
});
