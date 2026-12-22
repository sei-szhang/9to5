import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bundledFolders, openFolder, packageOf } from "../../src/app/scenarios";
import { checkReferences, loadPackage, readPackage, splitAvatars } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

const stamp = { now: "2000-01-01T00:00:00.000Z", appVersion: "test" };

function folder(id: string) {
  const found = bundledFolders().find((f) => f.id === id);
  if (!found) throw new Error(`${id} is missing`);
  return found;
}

function play(id: string, variant?: string, avatar?: string) {
  const opened = openFolder(folder(id), stamp, false, variant, avatar);
  if (opened.kind !== "scenario") throw new Error("not a scenario");
  return opened.scenario;
}

describe("avatars are separate from variants (SCR-620)", () => {
  it("plays any avatar in any variant, under the avatar's name", () => {
    const s = play("preset/full-scenario-test", "bob", "alice");
    expect(s.variant).toMatchObject({
      id: "bob",
      avatarId: "alice",
      player: { name: "Alice", title: "Coordinator", startRoom: { spaceId: "f1-office-east" } },
    });
    expect(s.variant?.intro?.role).toMatch(/^You are Alice, a/);
  });

  it("uses the variant's own avatar when the link names none", () => {
    expect(play("preset/full-scenario-test", "bob").variant?.player.name).toBe("Bob");
  });

  it("starts a run with the avatar's strengths and weaknesses", () => {
    const run = (avatar: string) => new Playtest(play("preset/test-objectives", "nia", avatar)).run;
    expect(run("nia").reputation).toBe(25);
    expect(run("joy").reputation).toBe(29);
    expect(run("joy").social.vibe).toBe(5);
    expect(run("rex").reputation).toBe(17);
    expect(run("rex").social.vibe).toBe(-20);
  });

  it("never lets an avatar decide a built-in Monday before it begins", () => {
    for (const f of bundledFolders()) {
      const pkg = packageOf(f);
      if (!pkg?.variants.length) continue;
      const file = [...f.files.keys()].find((n) => n.endsWith(".scnr")) ?? "";
      const problems = checkReferences(
        file,
        (n) => f.files.get(n),
        (p) => f.assets.get(p),
      );
      expect(
        problems.filter((p) => p.message.startsWith("Avatar ")),
        f.id,
      ).toEqual([]);
    }
  });

  it("warns about an avatar that does", () => {
    const f = folder("preset/test-objectives");
    const cast = structuredClone(f.files.get("cfg/avatars.json")) as {
      avatars: { id: string; adjust?: unknown }[];
    };
    const doc = structuredClone(f.files.get("cfg/variants.json")) as {
      variants: { objectives: unknown }[];
    };
    cast.avatars[0]!.adjust = { reputation: 10 };
    doc.variants[0]!.objectives = [{ day: "mon", goals: [{ kind: "reputation", min: 30 }] }];
    const changed: Record<string, unknown> = {
      "cfg/avatars.json": cast,
      "cfg/variants.json": doc,
    };
    const problems = checkReferences(
      "test-objectives.scnr",
      (n) => changed[n] ?? f.files.get(n),
      (p) => f.assets.get(p),
    );
    expect(problems.map((p) => p.message).join()).toContain('Avatar "nia" meets');
  });

  const dir = "content/test/full-scenario-test/";
  const read = (n: string) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown;
  const PKG = "full-scenario-test.scnr";
  /** The Full Scenario Test as an older scenario: no avatars file, `variants` as given. */
  const older = (variants: unknown) => {
    const { avatars: _, ...pkg } = read(PKG) as Record<string, unknown>;
    return (n: string) => (n === PKG ? pkg : n === "cfg/variants.json" ? variants : read(n));
  };
  const loads = (reader: (n: string) => unknown) => {
    const load = loadPackage(reader, PKG, {
      ...stamp,
      asset: (p) => new Uint8Array(readFileSync(dir + p)),
      variantId: "bob",
    });
    expect(load.problems).toEqual([]);
    expect(load.scenario?.variant?.player).toMatchObject({ name: "Bob", title: "Coordinator" });
  };

  it("still loads a version 1 file, whose variants hold the player", () => {
    const now = readPackage(PKG, read(PKG), read).pkg!;
    const old = {
      format: "9to5-variants",
      version: 1,
      variants: now.variants.map(({ title, startRoom, avatar, ...v }) => {
        const who = now.avatars.find((a) => a.id === avatar)!;
        return { ...v, player: { name: who.name, title, startRoom, person: who.person } };
      }),
    };
    loads(older(old));
    expect(splitAvatars(old)?.variants).toMatchObject({ version: 3 });
  });

  it("still loads a version 2 file, which holds the avatars, and can split it", () => {
    const { avatars } = read("cfg/avatars.json") as { avatars: Record<string, unknown>[] };
    const named = avatars.map(({ firstName, lastName, thoughts: _own, ...a }) => ({
      ...a,
      name: [firstName, lastName].filter(Boolean).join(" "),
    }));
    const old = { ...(read("cfg/variants.json") as object), version: 2, avatars: named };
    loads(older(old));
    expect(splitAvatars(old)).toMatchObject({
      avatars: {
        format: "9to5-avatars",
        version: 2,
        avatars: avatars.map(({ thoughts: _own, ...a }) => a),
      },
      variants: read("cfg/variants.json"),
    });
  });

  it("refuses avatars in two places, or in none", () => {
    const two = {
      ...(read("cfg/variants.json") as object),
      version: 2,
      avatars: [{ id: "x", name: "X" }],
    };
    const both = readPackage(PKG, read(PKG), (n) => (n === "cfg/variants.json" ? two : read(n)));
    expect(both.problems.map((p) => p.message).join()).toContain("Avatars are in cfg/avatars.json");
    const none = older(read("cfg/variants.json"));
    expect(
      readPackage(PKG, none(PKG), none)
        .problems.map((p) => p.message)
        .join(),
    ).toContain("needs an avatars file");
  });
});
