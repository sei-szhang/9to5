import type { Scenario } from "../workweek";

/** One block of the start-of-run popup. */
export interface IntroSection {
  readonly heading: string;
  readonly text: string;
}

/** What the start-of-run popup shows (round 3b item 7). */
export interface Intro {
  /** The scenario's name. */
  readonly title: string;
  readonly sections: readonly IntroSection[];
  /** The hint for a new player. */
  readonly firstTime: string;
}

/** The hint every intro ends with: the computer holds the Inbox, the tasks and the Help! app. */
export const FIRST_TIME_HINT =
  "First time? Click the computer in front of you, then open the Help! app for a short manual.";

/**
 * The popup's text from the variant's `intro` (background, level, role, goal). A field the
 * variant leaves out gets no block, except the role, which falls back to the player's name and
 * title, so a scenario without an intro still shows who the player is.
 */
export function introOf(scenario: Scenario | undefined, scenarioName: string): Intro {
  const v = scenario?.variant;
  const intro = v?.intro;
  const sections: IntroSection[] = [];
  const add = (heading: string, text: string | undefined): void => {
    if (text?.trim()) sections.push({ heading, text: text.trim() });
  };
  add("Background", intro?.background);
  add("This level", intro?.level);
  const p = v?.player;
  add(
    "Who you are",
    intro?.role ?? (p ? `You are ${p.name}${p.title ? `, ${p.title}` : ""}.` : undefined),
  );
  add("Your goal", intro?.goal);
  return { title: scenarioName, sections, firstTime: FIRST_TIME_HINT };
}
