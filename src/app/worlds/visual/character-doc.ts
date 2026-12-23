import type { PersonSound } from "../../../core";
/**
 * The edits of the visual character editor (SCR-700) as pure functions on the JSON documents, so the
 * fields it does not show are kept and a value put back to its default is left out again.
 */
import {
  CHARACTERS_FORMAT,
  CHARACTERS_VERSION,
  NAME_PART_MAX,
  upgradeCharacters,
  type WorldCharacter,
  type SocialAxis,
  upgradeAxisNames,
} from "../../../workweek";

/** A character as written in the file (version 2): every field may still be missing or half-typed. */
export type CharacterEntry = Partial<WorldCharacter> & Record<string, unknown>;
/** A characters document. */
export type CharactersDoc = Record<string, unknown> & {
  readonly characters: readonly CharacterEntry[];
};
type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The JSON object in `text`, or undefined. */
export function parseObject(text: string | undefined): Json | undefined {
  try {
    const doc = upgradeAxisNames(JSON.parse(text ?? "") as unknown);
    return isObject(doc) ? doc : undefined;
  } catch {
    return undefined;
  }
}

/** The document in `text`, when it has a list of characters the editor can show. */
export function parseCharactersDoc(text: string | undefined): CharactersDoc | undefined {
  const doc = parseObject(text);
  if (!doc || !Array.isArray(doc.characters) || !doc.characters.every(isObject)) return undefined;
  // A version 1 file is shown, and written by the first edit, as version 2.
  const current = (upgradeCharacters(doc) ?? doc) as CharactersDoc;
  return { ...current, characters: current.characters.map(withoutFace) };
}

/** A character without the retired `face` (SCR-1470): an edit drops it from the file. */
function withoutFace<T extends object>(character: T): T {
  const person = (character as { person?: unknown }).person;
  if (!isObject(person) || !("face" in person)) return character;
  return {
    ...character,
    person: Object.fromEntries(Object.entries(person).filter(([key]) => key !== "face")),
  };
}

/** A document as file text. */
export function toText(doc: object): string {
  return `${JSON.stringify(doc, null, 2)}\n`;
}

/** A new characters document with one character. */
export function newCharactersDoc(): CharactersDoc {
  return {
    format: CHARACTERS_FORMAT,
    version: CHARACTERS_VERSION,
    characters: [{ id: "new-character", firstName: "New", lastName: "Character", person: {} }],
  };
}

/** `characters[index]` replaced. */
export function withCharacter(
  doc: CharactersDoc,
  index: number,
  next: CharacterEntry,
): CharactersDoc {
  return { ...doc, characters: doc.characters.map((a, i) => (i === index ? next : a)) };
}

/** `base`, else `base-2`, `base-3`, ...: the first id no character has. */
export function freeId(doc: CharactersDoc, base: string): string {
  const taken = new Set(doc.characters.map((a) => a.id));
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${String(n)}`;
  return id;
}

/** A copy of `from` (or a plain figure) added at the end. */
export function addCharacter(doc: CharactersDoc, from?: CharacterEntry): CharactersDoc {
  const base = from ? `${from.id ?? "character"}-copy` : "new-character";
  const names = from
    ? { lastName: `${from.lastName ?? ""} copy`.trim().slice(0, NAME_PART_MAX) }
    : { firstName: "New", lastName: "Character" };
  const next = { ...(from ?? { person: {} }), ...names, id: freeId(doc, base) };
  return { ...doc, characters: [...doc.characters, next] };
}

/** The document without `characters[index]`. */
export function removeCharacter(doc: CharactersDoc, index: number): CharactersDoc {
  return { ...doc, characters: doc.characters.filter((_, i) => i !== index) };
}

/** Why `id` cannot be the id of `characters[index]`, or undefined when it can. */
export function idProblem(doc: CharactersDoc, index: number, id: string): string | undefined {
  return takenIdProblem(doc.characters, index, id, "character");
}

/** Why `id` cannot be the id of `list[index]`: empty, badly formed or another's. */
export function takenIdProblem(
  list: readonly { readonly id?: string | undefined }[],
  index: number,
  id: string,
  what: string,
): string | undefined {
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id))
    return "An id is lower-case words joined by dashes, such as front-desk.";
  if (list.some((a, i) => i !== index && a.id === id))
    return `Another ${what} already has the id "${id}".`;
  return undefined;
}

/**
 * The scenarios document with its default character `from` renamed to `to`, or dropped when `to` is
 * undefined. Undefined when no scenario names it.
 */
export function retargetScenarios(
  scenarios: Json | undefined,
  from: string,
  to: string | undefined,
): Json | undefined {
  const list = scenarios?.scenarios;
  if (!Array.isArray(list)) return undefined;
  const names = (v: unknown): v is Json => isObject(v) && v.character === from;
  if (!list.some(names)) return undefined;
  const next = list.map((v: unknown) => {
    if (!names(v)) return v;
    const { character: _old, ...rest } = v;
    return to === undefined ? rest : { ...v, character: to };
  });
  return { ...scenarios, scenarios: next };
}

/** One look set; `person` is created when the character had none. */
export function withLook<T extends { readonly person?: object | undefined }>(
  a: T,
  key: string,
  value: unknown,
): T {
  return { ...a, person: { ...a.person, [key]: value } };
}

/** Gender and voice set; a missing one keeps what was there. */
export function withSound(a: CharacterEntry, sound: PersonSound): CharacterEntry {
  const set = Object.fromEntries(Object.entries(sound).filter(([, v]) => v !== undefined));
  return { ...a, person: { ...a.person, ...set } };
}

/** The adjustment of Reputation or one social axis; 0 leaves it out. */
export function withAdjust(
  a: CharacterEntry,
  key: "reputation" | SocialAxis,
  value: number,
): CharacterEntry {
  const adjust: Json = { ...a.adjust };
  let social: Json = { ...a.adjust?.social };
  const set = (on: Json): Json => {
    const rest = Object.fromEntries(Object.entries(on).filter(([k]) => k !== key || value !== 0));
    return value === 0 ? rest : { ...rest, [key]: value };
  };
  if (key === "reputation") {
    if (value === 0) delete adjust.reputation;
    else adjust.reputation = value;
  } else social = set(social);
  if (Object.keys(social).length > 0) adjust.social = social;
  else delete adjust.social;
  const { adjust: _old, ...rest } = a;
  return Object.keys(adjust).length > 0 ? { ...rest, adjust } : rest;
}

/** What the editor calls a character: first and last name, else its id. */
export function characterTitle(a: CharacterEntry): string {
  return [a.firstName, a.lastName].filter(Boolean).join(" ") || (a.id ?? "Character");
}

/** The last name set; an empty one is left out. */
export function withLastName(a: CharacterEntry, value: string): CharacterEntry {
  const { lastName: _old, ...rest } = a;
  return value ? { ...rest, lastName: value } : rest;
}
