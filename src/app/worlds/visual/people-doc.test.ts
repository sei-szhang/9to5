import { describe, expect, it } from "vitest";
import { bundledFolder } from "../bundled";
import { referenceCheck } from "../references";
import { textsOfFolder } from "../store";
import {
  addPerson,
  filesNaming,
  parsePeopleDoc,
  personIdProblem,
  personReferences,
  withPerson,
  withSound,
  withText,
} from "./people-doc";
import { toText } from "./character-doc";

const text = JSON.stringify({
  format: "9to5-people-bank",
  personalities: [{ id: "calm", label: "Calm" }],
  people: [{ id: "a", title: "Cook", person: { top: "dress" } }, { id: "b" }],
});
const doc = parsePeopleDoc(text);
if (!doc) throw new Error("no people");
const [first] = doc.people;
if (!first) throw new Error("no first person");

describe("the People editor's changes (SCR-1310)", () => {
  it("sets one person's gender and voice and keeps the rest", () => {
    expect(withSound(first, { gender: "female", voice: undefined }).person).toEqual({
      top: "dress",
      gender: "female",
    });
  });

  it("leaves an emptied title out, and adds people under free ids", () => {
    expect(withText(first, "title", "")).not.toHaveProperty("title");
    const more = addPerson(addPerson(doc), doc.people[0]);
    expect(more.people.map((p) => p.id)).toEqual(["a", "b", "new-colleague", "a-copy"]);
    expect(more.people[2]?.personalityId).toBe("calm");
  });

  it("refuses an id that is empty, badly formed or taken", () => {
    expect(personIdProblem(doc, 0, "")).toBeDefined();
    expect(personIdProblem(doc, 0, "Two Words")).toBeDefined();
    expect(personIdProblem(doc, 0, "b")).toContain("already");
    expect(personIdProblem(doc, 0, "a")).toBeUndefined();
  });

  it("shows nothing for a file that lists no people", () => {
    expect(parsePeopleDoc("{")).toBeUndefined();
    expect(parsePeopleDoc("{}")).toBeUndefined();
  });
});

describe("renaming a person (SCR-1310)", () => {
  const folder = bundledFolder("preset/full-world-test");
  if (!folder) throw new Error("no folder");
  const texts = textsOfFolder(folder);
  const bankName = "lib/people-bank.json";
  const bank = parsePeopleDoc(texts.get(bankName));
  if (!bank) throw new Error("no bank");

  it.each(bank.people.map((p, i) => [p.id ?? "", i] as const))(
    "leaves no broken link after %s is renamed",
    (id, index) => {
      const changed = personReferences(texts, bankName, id, "someone-else");
      const person = bank.people[index];
      const renamed = toText(withPerson(bank, index, { ...person, id: "someone-else" }));
      const next = new Map([...texts, ...changed, [bankName, renamed]]);
      expect([...changed.keys()]).toEqual(filesNaming(texts, bankName, id));
      expect(referenceCheck(next, folder.assets).problems).toEqual([]);
      expect(filesNaming(next, bankName, id)).toEqual([]);
    },
  );
});
