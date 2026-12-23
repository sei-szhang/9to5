import type { PersonLookInput, PersonSound } from "../../../core";
import { parseObject, toText } from "./avatar-doc";

/** A coworker as the People bank writes them, for the Visualize view (SCR-1241). */
export interface PersonEntry {
  readonly id?: string;
  readonly name?: string;
  readonly title?: string;
  readonly personalityId?: string;
  readonly manner?: string;
  readonly person?: PersonLookInput;
}

/** The parts of a People bank the view reads. */
export interface PeopleDoc {
  readonly people: readonly PersonEntry[];
  readonly personalities?: readonly { readonly id?: string; readonly label?: string }[];
}

/** The bank when its text is JSON with a list of people, else undefined. */
export function parsePeopleDoc(text: string | undefined): PeopleDoc | undefined {
  const doc = parseObject(text);
  return Array.isArray(doc?.people) ? (doc as unknown as PeopleDoc) : undefined;
}

/** The bank's text with one person's gender and voice set; a missing one is left out. */
export function withSound(doc: PeopleDoc, index: number, sound: PersonSound): string {
  const people = doc.people.map((p, i) => {
    if (i !== index) return p;
    const set = Object.fromEntries(Object.entries(sound).filter(([, v]) => v !== undefined));
    return { ...p, person: { ...p.person, ...set } };
  });
  return toText({ ...doc, people });
}
