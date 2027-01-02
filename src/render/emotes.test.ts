import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { EMOTES, emoteCommand, type EmoteId } from "../core";
import { Character, ownViewStyle } from "./character";

const IDS = Object.keys(EMOTES) as EmoteId[];
const STILL = { state: "idle", phase: 0 } as const;
const WALKING = { state: "walk", phase: 1 } as const;

const person = (mood?: "neutral", style: "lifelike" | "comic" = "lifelike"): Character =>
  new Character(undefined, "#888888", mood, style);

/** Every part's place and turn, to tell two poses apart. */
function shape(c: Character): number[] {
  c.root.updateMatrixWorld(true);
  const out: number[] = [];
  c.root.traverse((o) => out.push(...o.matrixWorld.elements));
  return out;
}

const play = (c: Character, seconds: number, pose: typeof STILL | typeof WALKING = STILL): void => {
  for (let t = 0; t < seconds; t += 0.1) c.update(0, 0, 0, 0, pose, 0.1);
};

const far = (a: number[], b: number[]): number =>
  Math.max(...a.map((v, i) => Math.abs(v - (b[i] ?? 0))));

describe("emote commands", () => {
  it("reads a slash and a name, and nothing else", () => {
    expect(emoteCommand(" /Bow ")).toBe("bow");
    for (const id of IDS) expect(emoteCommand(`/${id}`)).toBe(id);
    for (const line of ["bow", "/bow now", "/auto", "/toString", "/constructor", "/"])
      expect(emoteCommand(line)).toBeUndefined();
  });
});

describe("emotes", () => {
  it.each(IDS)("moves the figure for /%s and leaves it as it was", (id) => {
    for (const style of ["lifelike", "comic"] as const) {
      const c = person(undefined, style);
      const twin = person(undefined, style);
      c.emote(id);
      play(c, EMOTES[id].seconds * 0.4);
      play(twin, EMOTES[id].seconds * 0.4);
      expect(far(shape(c), shape(twin)), style).toBeGreaterThan(0.01);
      play(c, EMOTES[id].seconds);
      play(twin, EMOTES[id].seconds);
      expect(c.emoting).toBeUndefined();
      expect(far(shape(c), shape(twin)), style).toBeLessThan(1e-6);
      c.dispose();
      twin.dispose();
    }
  });

  it("stops the player's at the first step, and nobody else's", () => {
    const player = person("neutral");
    const other = person();
    for (const c of [player, other]) {
      c.emote("dance");
      play(c, 0.5, WALKING);
    }
    expect(player.emoting).toBeUndefined();
    expect(other.emoting).toBe("dance");
  });

  it("changes to the next command at once, but does not clap over a dance", () => {
    const c = person("neutral");
    c.emote("bow");
    c.emote("wave");
    expect(c.emoting).toBe("wave");
    c.emote("dance");
    c.emote("clap");
    expect(c.emoting).toBe("dance");
  });
});

describe("the player's own view", () => {
  it("hides the head and the floor marker, and stands a little back", () => {
    const c = person("neutral");
    const seen = (name: string): boolean | undefined => c.root.getObjectByName(name)?.visible;
    c.setOwnView(true);
    expect([seen("head"), seen("facing-arrow"), seen("torso")]).toEqual([false, false, true]);
    const torso = c.root.getObjectByName("torso") as THREE.Mesh;
    c.root.updateMatrixWorld(true);
    expect(torso.getWorldPosition(new THREE.Vector3()).x).toBeLessThan(0);
    c.setOwnView(false);
    expect([seen("head"), seen("facing-arrow")]).toEqual([true, true]);
  });

  it("gives the card styles a body to look down at", () => {
    expect(ownViewStyle("pixel")).toBe("lifelike");
    expect(ownViewStyle("papercraft")).toBe("lifelike");
    expect(ownViewStyle("comic")).toBe("comic");
  });
});
