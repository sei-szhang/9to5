import { describe, expect, it } from "vitest";
import { bundledFolders, openFolder } from "../../src/app/scenarios";
import { Playtest } from "../helpers/playtest";

const stamp = { now: "2000-01-01T00:00:00.000Z", appVersion: "test" };

function play(avatar: string) {
  const folder = bundledFolders().find((f) => f.id === "preset/full-scenario-test");
  if (!folder) throw new Error("missing");
  const opened = openFolder(folder, stamp, false, "alice", avatar);
  if (opened.kind !== "scenario") throw new Error("not a scenario");
  return new Playtest(opened.scenario).run;
}

describe("thought bubbles (SCR-854)", () => {
  it("says the avatar's own line, else everyone's with the name in it", () => {
    const heard: string[] = [];
    const bob = play("bob");
    bob.onThought((t) => heard.push(t));
    bob.think("break");
    bob.think({ topic: "vibe", mark: -100 });
    expect(heard).toEqual(["Whew, I need a break.", "Come on Bob, people can't stand you now!"]);

    const own: string[] = [];
    const alice = play("alice");
    alice.onThought((t) => own.push(t));
    alice.think("break");
    expect(own).toEqual(["Five minutes, then the spreadsheet gets a rematch."]);
  });
});
