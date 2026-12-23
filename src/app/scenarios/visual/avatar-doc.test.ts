import { describe, expect, it } from "vitest";
import { avatarsSchema } from "../../../workweek/package";
import {
  addAvatar,
  freeId,
  idProblem,
  newAvatarsDoc,
  parseAvatarsDoc,
  removeAvatar,
  retargetVariants,
  toText,
  withAdjust,
  withAvatar,
  withLook,
} from "./avatar-doc";

describe("the visual avatar editor's edits (SCR-700)", () => {
  const doc = newAvatarsDoc();
  const first = doc.avatars[0]!;

  it("starts and adds avatars that match the schema", () => {
    const more = addAvatar(addAvatar(doc), first);
    expect(avatarsSchema.safeParse(more).success).toBe(true);
    expect(more.avatars.map((a) => a.id)).toEqual([
      "new-avatar",
      "new-avatar-2",
      "new-avatar-copy",
    ]);
    expect(removeAvatar(more, 1).avatars).toHaveLength(2);
    expect(freeId(more, "new-avatar")).toBe("new-avatar-3");
    expect(parseAvatarsDoc(toText(more))).toEqual(more);
  });

  it("sets looks and leaves neutral adjustments out", () => {
    expect(withLook(first, "top", "suit").person).toEqual({ top: "suit" });
    const old = { ...doc, avatars: [{ ...first, person: { top: "suit", face: "sad" } }] };
    expect(parseAvatarsDoc(toText(old))?.avatars[0]?.person).toEqual({ top: "suit" });
    const strong = withAdjust(withAdjust(first, "reputation", 5), "vibe", -3);
    expect(strong.adjust).toEqual({ reputation: 5, social: { vibe: -3 } });
    expect(withAdjust(strong, "vibe", 0).adjust).toEqual({ reputation: 5 });
    expect(withAdjust(withAdjust(strong, "vibe", 0), "reputation", 0)).toEqual(first);
    const named = withAvatar(doc, 0, { ...first, name: "Kim" });
    expect(named.avatars[0]?.name).toBe("Kim");
  });

  it("refuses ids that are malformed or taken", () => {
    const two = addAvatar(doc);
    expect(idProblem(two, 1, "Front Desk")).toMatch(/lower-case/);
    expect(idProblem(two, 1, "new-avatar")).toMatch(/already/);
    expect(idProblem(two, 1, "front-desk")).toBeUndefined();
  });

  it("keeps the variants' default avatars in step", () => {
    const variants = { variants: [{ id: "a", avatar: "kim" }, { id: "b" }] };
    expect(retargetVariants(variants, "kim", "lee")).toEqual({
      variants: [{ id: "a", avatar: "lee" }, { id: "b" }],
    });
    expect(retargetVariants(variants, "kim", undefined)).toEqual({
      variants: [{ id: "a" }, { id: "b" }],
    });
    expect(retargetVariants(variants, "nobody", "lee")).toBeUndefined();
  });

  it("gives nothing for a text it cannot show", () => {
    expect(parseAvatarsDoc("{")).toBeUndefined();
    expect(parseAvatarsDoc('{"avatars":[1]}')).toBeUndefined();
  });
});

describe("version 1 avatars files (SCR-851)", () => {
  it("are shown as version 2, with the name split", () => {
    const old = {
      format: "9to5-avatars",
      version: 1,
      avatars: [{ id: "a", name: "Ana de la Cruz", person: {} }],
    };
    expect(parseAvatarsDoc(toText(old))).toMatchObject({
      version: 2,
      avatars: [{ id: "a", firstName: "Ana", lastName: "de la Cruz" }],
    });
  });
});
