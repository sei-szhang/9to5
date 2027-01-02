/** Meeting memory: pairs of faces. */
import type { PersonLookInput, Rng } from "../../../core";
import type { Levels } from "../types";
import { shuffledOrder } from "./shared";

// --- Meeting Memory --------------------------------------------------------------------

/** A face as Meeting Memory shows it: the name under it and how the person looks. */
export interface MemoryCard {
  readonly label: string;
  readonly look: PersonLookInput | undefined;
}

type Npcs = readonly {
  readonly id: string;
  readonly name: string;
  readonly person?: PersonLookInput | undefined;
}[];

/** How many pairs a level has. */
export const memoryPairs = (level: Levels["meeting-memory"]): number =>
  level.people?.length ?? level.pairs ?? 4;

/** The faces of a level: the ones it names (SCR-711), else NPCs drawn by chance. */
export function memoryFaces(
  level: Levels["meeting-memory"],
  npcs: Npcs,
  rng: Rng,
): (MemoryCard | undefined)[] {
  const card = (p: Npcs[number] | undefined): MemoryCard | undefined =>
    p && { label: p.name.split(" ")[0] ?? p.name, look: p.person };
  return (
    level.people?.map((face) =>
      "name" in face
        ? { label: face.name, look: face.person }
        : card(npcs.find((p) => p.id === face.personId)),
    ) ??
    shuffledOrder(npcs.length, rng)
      .slice(0, memoryPairs(level))
      .map((i) => card(npcs[i]))
  );
}

/** What is wrong with the faces a level names, if anything. */
export function memoryFacesProblem(
  level: Levels["meeting-memory"],
  npcs: Npcs,
): string | undefined {
  const faces = level.people ?? [];
  const lost = faces.find((f) => "personId" in f && !npcs.some((p) => p.id === f.personId));
  if (lost && "personId" in lost) return `Unknown person "${lost.personId}".`;
  if (level.pairs !== undefined && level.people && level.pairs !== level.people.length)
    return "Name as many faces as there are pairs.";
  const names = faces.map((f) =>
    "name" in f ? f.name : npcs.find((p) => p.id === f.personId)?.name.split(" ")[0],
  );
  return new Set(names).size === names.length ? undefined : "Two faces have the same name.";
}
