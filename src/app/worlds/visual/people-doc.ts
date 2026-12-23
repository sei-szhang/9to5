/**
 * The edits of the People visual editor (SCR-1310) as pure functions on the JSON documents, so the
 * fields it does not show are kept.
 */
import type { PersonLookInput, PersonSound } from "../../../core";
import { parseObject, takenIdProblem, toText } from "./character-doc";

/** A colleague as the People bank writes them: every field may still be missing or half-typed. */
export interface PersonEntry {
  readonly id?: string;
  readonly name?: string;
  readonly title?: string;
  readonly personalityId?: string;
  readonly manner?: string;
  readonly person?: PersonLookInput;
}

/** The parts of a People bank the editor reads. */
export interface PeopleDoc {
  readonly people: readonly PersonEntry[];
  readonly personalities?: readonly { readonly id?: string; readonly label?: string }[];
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The bank when its text is JSON with a list of people, else undefined. */
export function parsePeopleDoc(text: string | undefined): PeopleDoc | undefined {
  const doc = parseObject(text);
  return Array.isArray(doc?.people) && doc.people.every(isObject)
    ? (doc as unknown as PeopleDoc)
    : undefined;
}

/** `people[index]` replaced. */
export function withPerson(doc: PeopleDoc, index: number, next: PersonEntry): PeopleDoc {
  return { ...doc, people: doc.people.map((p, i) => (i === index ? next : p)) };
}

/** A text field set; an empty title or manner is left out, as neither may be empty. */
export function withText(
  p: PersonEntry,
  key: "name" | "title" | "manner" | "personalityId",
  value: string,
): PersonEntry {
  if (value !== "" || key === "name") return { ...p, [key]: value };
  return Object.fromEntries(Object.entries(p).filter(([k]) => k !== key));
}

/** Gender and voice set; a missing one keeps what was there. */
export function withSound(p: PersonEntry, sound: PersonSound): PersonEntry {
  const set = Object.fromEntries(Object.entries(sound).filter(([, v]) => v !== undefined));
  return { ...p, person: { ...p.person, ...set } };
}

/** A copy of `from` (or a plain figure) added at the end, under an id nobody has. */
export function addPerson(doc: PeopleDoc, from?: PersonEntry): PeopleDoc {
  const base = from ? `${from.id ?? "colleague"}-copy` : "new-colleague";
  const taken = new Set(doc.people.map((p) => p.id));
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${String(n)}`;
  const personalityId = doc.personalities?.[0]?.id;
  const next: PersonEntry = from
    ? { ...from, id, name: `${from.name ?? ""} copy`.trim().slice(0, 80) }
    : {
        id,
        name: "New colleague",
        ...(personalityId === undefined ? {} : { personalityId }),
        person: {},
      };
  return { ...doc, people: [...doc.people, next] };
}

/** The bank without `people[index]`. */
export function removePerson(doc: PeopleDoc, index: number): PeopleDoc {
  return { ...doc, people: doc.people.filter((_, i) => i !== index) };
}

/** Why `id` cannot be the id of `people[index]`, or undefined when it can. */
export function personIdProblem(doc: PeopleDoc, index: number, id: string): string | undefined {
  return takenIdProblem(doc.people, index, id, "person");
}

/**
 * `node` with every `personId` equal to `from` changed to `to`. Every file that names a person does
 * so under that key: placements, dialogue, social questions, greeting voices and minigame faces.
 * Returns `node` itself when nothing in it names them.
 */
function renamed(node: unknown, from: string, to: string): unknown {
  if (Array.isArray(node)) {
    const next = node.map((v) => renamed(v, from, to));
    return next.some((v, i) => v !== node[i]) ? next : node;
  }
  if (!isObject(node)) return node;
  const next = Object.entries(node).map(
    ([key, value]) =>
      [key, key === "personId" && value === from ? to : renamed(value, from, to)] as const,
  );
  return next.some(([key, value]) => value !== node[key]) ? Object.fromEntries(next) : node;
}

/** The new text of every file, other than `bank`, that names the person `from`. */
export function personReferences(
  texts: ReadonlyMap<string, string>,
  bank: string,
  from: string,
  to: string,
): Map<string, string> {
  const out = new Map<string, string>();
  for (const [name, text] of texts) {
    const doc = name === bank ? undefined : parseObject(text);
    if (!doc) continue;
    const next = renamed(doc, from, to);
    if (next !== doc) out.set(name, toText(next as object));
  }
  return out;
}

/** The files, other than `bank`, that name the person `id`. */
export function filesNaming(
  texts: ReadonlyMap<string, string>,
  bank: string,
  id: string,
): string[] {
  // Renaming to another id changes exactly the files that hold this one.
  return [...personReferences(texts, bank, id, `${id}-x`).keys()];
}
