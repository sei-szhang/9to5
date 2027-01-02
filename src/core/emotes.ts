/**
 * The emotes people make (SCR-2660): the player types one in the chat box, NPCs make some on their
 * own. How each looks is the renderer's; this is which there are and how long they last.
 */

/** Each emote, how long it takes, and what the chat says when the player makes it. */
export const EMOTES = {
  bow: { seconds: 1.8, said: "You bow." },
  wave: { seconds: 1.8, said: "You wave." },
  clap: { seconds: 2, said: "You clap." },
  facepalm: { seconds: 2.4, said: "You facepalm." },
  dance: { seconds: 3.2, said: "You dance." },
  cheer: { seconds: 2, said: "You cheer." },
  shrug: { seconds: 1.8, said: "You shrug." },
  nod: { seconds: 1.4, said: "You nod." },
  point: { seconds: 1.8, said: "You point." },
  salute: { seconds: 1.6, said: "You salute." },
  think: { seconds: 3, said: "You think it over." },
  spin: { seconds: 1.4, said: "You spin around." },
  stretch: { seconds: 3, said: "You stretch." },
} as const;

/** One emote's name, as typed after the slash. */
export type EmoteId = keyof typeof EMOTES;

/** The emote a chat line asks for, such as `/bow`; undefined for any other line. */
export function emoteCommand(text: string): EmoteId | undefined {
  const name = /^\/([a-z]+)$/i.exec(text.trim())?.[1]?.toLowerCase();
  return name !== undefined && Object.hasOwn(EMOTES, name) ? (name as EmoteId) : undefined;
}
