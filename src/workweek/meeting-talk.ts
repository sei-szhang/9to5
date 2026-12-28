/**
 * Who says what before a meeting step (SCR-2460): the opening lines, each by its own speaker, then
 * what the sender says about the step. Pure.
 */

/** One line of a meeting's talk, and the NPC placement that says it, where the speaker is one. */
export interface TalkLine {
  readonly speaker: string;
  readonly npcId: string | undefined;
  readonly text: string;
}

/** An NPC a line may be spoken by. */
export interface Speaker {
  readonly npcId: string;
  readonly name: string;
}

const words = (name: string): string[] => name.toLowerCase().split(/\s+/);

/**
 * The NPC called `name`: by the whole name, else the only one whose name has every word of it
 * ("Ida" is Ida Kroll).
 */
export function speakerNpc(cast: readonly Speaker[], name: string): string | undefined {
  const exact = cast.find((c) => c.name === name);
  if (exact) return exact.npcId;
  const asked = words(name);
  const found = cast.filter((c) => {
    const has = words(c.name);
    return asked.every((w) => has.includes(w));
  });
  return found.length > 0 && found.every((c) => c.name === found[0]?.name)
    ? found[0]?.npcId
    : undefined;
}

/**
 * The lines of one step: the meeting's opening lines before the first, then the sender's words
 * about the step. A sender who is no NPC (a calendar, a newsletter) is spoken for by the first
 * speaker who is one.
 */
export function talkLines(
  cast: readonly Speaker[],
  opening: readonly { readonly speaker: string; readonly text: string }[],
  step: number,
  briefing: { readonly from: string; readonly text: string } | undefined,
): TalkLine[] {
  const said = (speaker: string, text: string): TalkLine => ({
    speaker,
    npcId: speakerNpc(cast, speaker),
    text,
  });
  const lines = step === 0 ? opening.map((l) => said(l.speaker, l.text)) : [];
  if (!briefing) return lines;
  const chair = opening.find((l) => speakerNpc(cast, l.speaker) !== undefined);
  const from =
    speakerNpc(cast, briefing.from) === undefined && chair ? chair.speaker : briefing.from;
  return [...lines, said(from, briefing.text)];
}
