import type { HelpTopic } from "./help-watch";

/** One in-game help dialog: less than the Help! page says, in its words. */
export interface HelpTip {
  readonly title: string;
  /** May name the world's apps as `{tasks}`, `{me}` and so on; PC-only words are marked. */
  readonly lines: readonly string[];
  /** What the picture shows, for readers who do not see it. */
  readonly alt: string;
}

const REPUTATION = ["Reputation is how your work is seen."];
const SOCIAL = ["Social capital is your standing with people."];

/** The words of each help dialog. */
export const HELP_TIPS: Readonly<Record<HelpTopic, HelpTip>> = {
  task: {
    title: "Your first task",
    lines: [
      "Do it on time.",
      "A red ! on the Menu: a task waits in {tasks}<!--pc--> (key T)<!--/pc-->.",
    ],
    alt: "Today's objectives and the open task, under your character",
  },
  collectible: {
    title: "A collectible",
    lines: ["See {me}, then Collectibles."],
    alt: "The Collectibles tab, with found and missing pieces",
  },
  ep: {
    title: "EP (experience points)",
    lines: ["EP buys perks, and you keep it."],
    alt: "The EP count beside your character",
  },
  pp: {
    title: "PP (productivity points)",
    lines: ["PP is your score for this run."],
    alt: "The PP count beside your character",
  },
  "reputation-up": {
    title: "Reputation up",
    lines: REPUTATION,
    alt: "The Reputation bar beside your character",
  },
  "reputation-down": {
    title: "Reputation down",
    lines: REPUTATION,
    alt: "The Reputation bar beside your character",
  },
  "social-up": {
    title: "Social capital gained",
    lines: SOCIAL,
    alt: "The four social capital bars",
  },
  "social-down": {
    title: "Social capital lost",
    lines: SOCIAL,
    alt: "The four social capital bars",
  },
  objective: {
    title: "Objective met",
    lines: ["Miss a day's objectives and the run ends."],
    alt: "An objective with a check mark",
  },
};
