import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bundledFolders, openFolder, packageOf } from "../../src/app/worlds";
import { checkReferences, loadPackage, readPackage, splitCharacters } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

const stamp = { now: "2000-01-01T00:00:00.000Z", appVersion: "test" };

function folder(id: string) {
  const found = bundledFolders().find((f) => f.id === id);
  if (!found) throw new Error(`${id} is missing`);
  return found;
}

function play(id: string, scenario?: string, character?: string) {
  const opened = openFolder(folder(id), stamp, false, scenario, character);
  if (opened.kind !== "world") throw new Error("not a world");
  return opened.world;
}

describe("characters are separate from scenarios (SCR-620)", () => {
  it("plays any character in any scenario, under the character's name", () => {
    const s = play("preset/full-world-test", "bob", "alice");
    expect(s.scenario).toMatchObject({
      id: "bob",
      characterId: "alice",
      player: { name: "Alice", title: "Coordinator", startRoom: { spaceId: "f1-office-east" } },
    });
    expect(s.scenario?.intro?.role).toMatch(/^You are Alice, a/);
  });

  it("uses the scenario's own character when the link names none", () => {
    expect(play("preset/full-world-test", "bob").scenario?.player.name).toBe("Bob");
  });

  it("starts a run with the character's strengths and weaknesses", () => {
    const run = (character: string) =>
      new Playtest(play("preset/tutorial-characters", "nia", character)).run;
    expect(run("nia").reputation).toBe(25);
    expect(run("joy").reputation).toBe(29);
    expect(run("joy").social.vibe).toBe(5);
    expect(run("rex").reputation).toBe(17);
    expect(run("rex").social.vibe).toBe(-20);
  });

  it("never lets a character decide a built-in Monday before it begins", () => {
    for (const f of bundledFolders()) {
      const pkg = packageOf(f);
      if (!pkg?.scenarios.length) continue;
      const file = [...f.files.keys()].find((n) => n.endsWith(".world")) ?? "";
      const problems = checkReferences(
        file,
        (n) => f.files.get(n),
        (p) => f.assets.get(p),
      );
      expect(
        problems.filter((p) => p.message.startsWith("Character ")),
        f.id,
      ).toEqual([]);
    }
  });

  it("warns about a character that does", () => {
    const f = folder("preset/tutorial-characters");
    const cast = structuredClone(f.files.get("cfg/characters.json")) as {
      characters: { id: string; adjust?: unknown }[];
    };
    const doc = structuredClone(f.files.get("cfg/scenarios.json")) as {
      scenarios: { objectives: unknown }[];
    };
    cast.characters[0]!.adjust = { reputation: 10 };
    doc.scenarios[0]!.objectives = [{ day: "mon", goals: [{ kind: "reputation", min: 30 }] }];
    const changed: Record<string, unknown> = {
      "cfg/characters.json": cast,
      "cfg/scenarios.json": doc,
    };
    const problems = checkReferences(
      "tutorial-characters.world",
      (n) => changed[n] ?? f.files.get(n),
      (p) => f.assets.get(p),
    );
    expect(problems.map((p) => p.message).join()).toContain('Character "nia" meets');
  });

  const dir = "content/tutorial/full-world-test/";
  const read = (n: string) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown;
  const PKG = "full-world-test.world";
  /** The Full World Test as an older world: no characters file, `scenarios` as given. */
  const older = (scenarios: unknown) => {
    const { characters: _, ...pkg } = read(PKG) as Record<string, unknown>;
    return (n: string) => (n === PKG ? pkg : n === "cfg/scenarios.json" ? scenarios : read(n));
  };
  const loads = (reader: (n: string) => unknown) => {
    const load = loadPackage(reader, PKG, {
      ...stamp,
      asset: (p) => new Uint8Array(readFileSync(dir + p)),
      scenarioId: "bob",
    });
    expect(load.problems).toEqual([]);
    expect(load.world?.scenario?.player).toMatchObject({ name: "Bob", title: "Coordinator" });
  };

  it("still loads a version 1 file, whose scenarios hold the player", () => {
    const now = readPackage(PKG, read(PKG), read).pkg!;
    const old = {
      format: "9to5-scenarios",
      version: 1,
      scenarios: now.scenarios.map(({ title, startRoom, character, ...v }) => {
        const who = now.characters.find((a) => a.id === character)!;
        return { ...v, player: { name: who.name, title, startRoom, person: who.person } };
      }),
    };
    loads(older(old));
    expect(splitCharacters(old)?.scenarios).toMatchObject({ version: 3 });
  });

  it("still loads a version 2 file, which holds the characters, and can split it", () => {
    const { characters } = read("cfg/characters.json") as { characters: Record<string, unknown>[] };
    const named = characters.map(({ firstName, lastName, thoughts: _own, ...a }) => ({
      ...a,
      name: [firstName, lastName].filter(Boolean).join(" "),
    }));
    const old = { ...(read("cfg/scenarios.json") as object), version: 2, characters: named };
    loads(older(old));
    expect(splitCharacters(old)).toMatchObject({
      characters: {
        format: "9to5-characters",
        version: 2,
        characters: characters.map(({ thoughts: _own, ...a }) => a),
      },
      scenarios: read("cfg/scenarios.json"),
    });
  });

  it("refuses characters in two places, or in none", () => {
    const two = {
      ...(read("cfg/scenarios.json") as object),
      version: 2,
      characters: [{ id: "x", name: "X" }],
    };
    const both = readPackage(PKG, read(PKG), (n) => (n === "cfg/scenarios.json" ? two : read(n)));
    expect(both.problems.map((p) => p.message).join()).toContain(
      "Characters are in cfg/characters.json",
    );
    const none = older(read("cfg/scenarios.json"));
    expect(
      readPackage(PKG, none(PKG), none)
        .problems.map((p) => p.message)
        .join(),
    ).toContain("needs a characters file");
  });
});
