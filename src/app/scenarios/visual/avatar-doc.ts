import type { PersonSound } from "../../../core";
/**
 * The edits of the visual avatar editor (SCR-700) as pure functions on the JSON documents, so the
 * fields it does not show are kept and a value put back to its default is left out again.
 */
import {
  AVATARS_FORMAT,
  AVATARS_VERSION,
  NAME_PART_MAX,
  upgradeAvatars,
  type ScenarioAvatar,
  type SocialAxis,
  upgradeAxisNames,
} from "../../../workweek";

/** An avatar as written in the file (version 2): every field may still be missing or half-typed. */
export type AvatarEntry = Partial<ScenarioAvatar> & Record<string, unknown>;
/** An avatars document. */
export type AvatarsDoc = Record<string, unknown> & { readonly avatars: readonly AvatarEntry[] };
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

/** The document in `text`, when it has a list of avatars the editor can show. */
export function parseAvatarsDoc(text: string | undefined): AvatarsDoc | undefined {
  const doc = parseObject(text);
  if (!doc || !Array.isArray(doc.avatars) || !doc.avatars.every(isObject)) return undefined;
  // A version 1 file is shown, and written by the first edit, as version 2.
  const current = (upgradeAvatars(doc) ?? doc) as AvatarsDoc;
  return { ...current, avatars: current.avatars.map(withoutFace) };
}

/** An avatar without the retired `face` (SCR-1470): an edit drops it from the file. */
function withoutFace<T extends object>(avatar: T): T {
  const person = (avatar as { person?: unknown }).person;
  if (!isObject(person) || !("face" in person)) return avatar;
  return {
    ...avatar,
    person: Object.fromEntries(Object.entries(person).filter(([key]) => key !== "face")),
  };
}

/** A document as file text. */
export function toText(doc: object): string {
  return `${JSON.stringify(doc, null, 2)}\n`;
}

/** A new avatars document with one avatar. */
export function newAvatarsDoc(): AvatarsDoc {
  return {
    format: AVATARS_FORMAT,
    version: AVATARS_VERSION,
    avatars: [{ id: "new-avatar", firstName: "New", lastName: "Avatar", person: {} }],
  };
}

/** `avatars[index]` replaced. */
export function withAvatar(doc: AvatarsDoc, index: number, next: AvatarEntry): AvatarsDoc {
  return { ...doc, avatars: doc.avatars.map((a, i) => (i === index ? next : a)) };
}

/** `base`, else `base-2`, `base-3`, ...: the first id no avatar has. */
export function freeId(doc: AvatarsDoc, base: string): string {
  const taken = new Set(doc.avatars.map((a) => a.id));
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${String(n)}`;
  return id;
}

/** A copy of `from` (or a plain figure) added at the end. */
export function addAvatar(doc: AvatarsDoc, from?: AvatarEntry): AvatarsDoc {
  const base = from ? `${from.id ?? "avatar"}-copy` : "new-avatar";
  const names = from
    ? { lastName: `${from.lastName ?? ""} copy`.trim().slice(0, NAME_PART_MAX) }
    : { firstName: "New", lastName: "Avatar" };
  const next = { ...(from ?? { person: {} }), ...names, id: freeId(doc, base) };
  return { ...doc, avatars: [...doc.avatars, next] };
}

/** The document without `avatars[index]`. */
export function removeAvatar(doc: AvatarsDoc, index: number): AvatarsDoc {
  return { ...doc, avatars: doc.avatars.filter((_, i) => i !== index) };
}

/** Why `id` cannot be the id of `avatars[index]`, or undefined when it can. */
export function idProblem(doc: AvatarsDoc, index: number, id: string): string | undefined {
  return takenIdProblem(doc.avatars, index, id, "avatar");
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
 * The variants document with its default avatar `from` renamed to `to`, or dropped when `to` is
 * undefined. Undefined when no variant names it.
 */
export function retargetVariants(
  variants: Json | undefined,
  from: string,
  to: string | undefined,
): Json | undefined {
  const list = variants?.variants;
  if (!Array.isArray(list)) return undefined;
  const names = (v: unknown): v is Json => isObject(v) && v.avatar === from;
  if (!list.some(names)) return undefined;
  const next = list.map((v: unknown) => {
    if (!names(v)) return v;
    const { avatar: _old, ...rest } = v;
    return to === undefined ? rest : { ...v, avatar: to };
  });
  return { ...variants, variants: next };
}

/** One look set; `person` is created when the avatar had none. */
export function withLook<T extends { readonly person?: object | undefined }>(
  a: T,
  key: string,
  value: unknown,
): T {
  return { ...a, person: { ...a.person, [key]: value } };
}

/** Gender and voice set; a missing one keeps what was there. */
export function withSound(a: AvatarEntry, sound: PersonSound): AvatarEntry {
  const set = Object.fromEntries(Object.entries(sound).filter(([, v]) => v !== undefined));
  return { ...a, person: { ...a.person, ...set } };
}

/** The adjustment of Reputation or one social axis; 0 leaves it out. */
export function withAdjust(
  a: AvatarEntry,
  key: "reputation" | SocialAxis,
  value: number,
): AvatarEntry {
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

/** What the editor calls an avatar: first and last name, else its id. */
export function avatarTitle(a: AvatarEntry): string {
  return [a.firstName, a.lastName].filter(Boolean).join(" ") || (a.id ?? "Avatar");
}

/** The last name set; an empty one is left out. */
export function withLastName(a: AvatarEntry, value: string): AvatarEntry {
  const { lastName: _old, ...rest } = a;
  return value ? { ...rest, lastName: value } : rest;
}
