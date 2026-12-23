import { describe, expect, it } from "vitest";
import { charactersSchema } from "../../../workweek/package";
import {
  addCharacter,
  freeId,
  idProblem,
  newCharactersDoc,
  parseCharactersDoc,
  removeCharacter,
  retargetScenarios,
  toText,
  withAdjust,
  withCharacter,
  withLook,
} from "./character-doc";

describe("the visual character editor's edits (SCR-700)", () => {
  const doc = newCharactersDoc();
  const first = doc.characters[0]!;

  it("starts and adds characters that match the schema", () => {
    const more = addCharacter(addCharacter(doc), first);
    expect(charactersSchema.safeParse(more).success).toBe(true);
    expect(more.characters.map((a) => a.id)).toEqual([
      "new-character",
      "new-character-2",
      "new-character-copy",
    ]);
    expect(removeCharacter(more, 1).characters).toHaveLength(2);
    expect(freeId(more, "new-character")).toBe("new-character-3");
    expect(parseCharactersDoc(toText(more))).toEqual(more);
  });

  it("sets looks and leaves neutral adjustments out", () => {
    expect(withLook(first, "top", "suit").person).toEqual({ top: "suit" });
    const old = { ...doc, characters: [{ ...first, person: { top: "suit", face: "sad" } }] };
    expect(parseCharactersDoc(toText(old))?.characters[0]?.person).toEqual({ top: "suit" });
    const strong = withAdjust(withAdjust(first, "reputation", 5), "vibe", -3);
    expect(strong.adjust).toEqual({ reputation: 5, social: { vibe: -3 } });
    expect(withAdjust(strong, "vibe", 0).adjust).toEqual({ reputation: 5 });
    expect(withAdjust(withAdjust(strong, "vibe", 0), "reputation", 0)).toEqual(first);
    const named = withCharacter(doc, 0, { ...first, name: "Kim" });
    expect(named.characters[0]?.name).toBe("Kim");
  });

  it("refuses ids that are malformed or taken", () => {
    const two = addCharacter(doc);
    expect(idProblem(two, 1, "Front Desk")).toMatch(/lower-case/);
    expect(idProblem(two, 1, "new-character")).toMatch(/already/);
    expect(idProblem(two, 1, "front-desk")).toBeUndefined();
  });

  it("keeps the scenarios' default characters in step", () => {
    const scenarios = { scenarios: [{ id: "a", character: "kim" }, { id: "b" }] };
    expect(retargetScenarios(scenarios, "kim", "lee")).toEqual({
      scenarios: [{ id: "a", character: "lee" }, { id: "b" }],
    });
    expect(retargetScenarios(scenarios, "kim", undefined)).toEqual({
      scenarios: [{ id: "a" }, { id: "b" }],
    });
    expect(retargetScenarios(scenarios, "nobody", "lee")).toBeUndefined();
  });

  it("gives nothing for a text it cannot show", () => {
    expect(parseCharactersDoc("{")).toBeUndefined();
    expect(parseCharactersDoc('{"characters":[1]}')).toBeUndefined();
  });
});

describe("version 1 characters files (SCR-851)", () => {
  it("are shown as version 2, with the name split", () => {
    const old = {
      format: "9to5-characters",
      version: 1,
      characters: [{ id: "a", name: "Ana de la Cruz", person: {} }],
    };
    expect(parseCharactersDoc(toText(old))).toMatchObject({
      version: 2,
      characters: [{ id: "a", firstName: "Ana", lastName: "de la Cruz" }],
    });
  });
});
