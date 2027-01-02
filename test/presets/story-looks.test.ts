/**
 * Every story world's later scenarios look different from its first where the player starts
 * (SCR-2650): the starting room has its own finish, and the starting computer stands elsewhere.
 */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Placement {
  id: string;
  spaceId: string;
  at: number[];
  canStart?: boolean;
}
interface Override {
  spaceId: string;
  presetId: string;
}
interface Scenarios {
  scenarios: { id: string; startRoom: { spaceId: string } }[];
}
interface Finishes {
  scenarios?: Record<string, { roomOverrides?: Override[] }>;
}
interface Furnishings {
  placements: Placement[];
  scenarios?: Record<string, { placements?: Placement[] }>;
}

const ROOT = "content/story/";
const worlds = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

const read = (world: string, path: string): unknown =>
  JSON.parse(readFileSync(`${ROOT}${world}/${path}`, "utf8"));

describe.each(worlds)("%s", (world) => {
  const [, ...later] = (read(world, "cfg/scenarios.json") as Scenarios).scenarios;
  const finishes = read(world, "cfg/building-finishes.json") as Finishes;
  const furnishings = read(world, "cfg/furnishings.json") as Furnishings;

  it.each(later)("$id has its own starting room", ({ id, startRoom }) => {
    const finish = finishes.scenarios?.[id]?.roomOverrides ?? [];
    expect(finish.map((o) => o.spaceId)).toContain(startRoom.spaceId);

    const moved = furnishings.scenarios?.[id]?.placements ?? [];
    const start = furnishings.placements.find(
      (p) => p.canStart && p.spaceId === startRoom.spaceId,
    )!;
    const own = moved.find((p) => p.id === start.id);
    expect(own?.at).toBeDefined();
    expect(own!.at).not.toEqual(start.at);
  });
});
