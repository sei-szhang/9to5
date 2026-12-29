import { forDevice, type ControlsKind } from "./device-text";

/** The picture each Help! page shows: a diagram or an in-game screenshot (see HelpApp). */
export type HelpDiagram =
  "flow" | "screen" | "marks" | "tasks" | "talk" | "points" | "calendar" | "access" | "explore";

/** One page of the Help! manual. */
export interface HelpPage {
  readonly id: string;
  readonly title: string;
  /** A short lead line. */
  readonly lead: string;
  /** Short bullet points. */
  readonly points: readonly string[];
  /** The points are numbered, to match the numbers on the picture. */
  readonly numbered?: true;
  readonly diagram: HelpDiagram;
}

/**
 * The pages of the Help! app, in order. Add a page here for every new feature (with a picture key:
 * a Mermaid flow in `diagrams/`, or a screenshot taken by tools/screenshots.mjs):
 * docs/engineering/playtest-harness.md says so.
 */
export const HELP_PAGES: readonly HelpPage[] = [
  {
    id: "objective",
    title: "Your goal",
    lead: "Work 9 to 5 for up to five days, and score PP (productivity points).",
    points: [
      "Do tasks from your {inbox} and from people, on time.",
      "Talk to people to earn Reputation (how your work is seen) and social capital (your standing).",
      "At 5 PM you see how the day went, and then a new day starts.",
      "Miss a day's objectives and the run ends. Bonus goals are extra.",
    ],
    diagram: "flow",
  },
  {
    id: "screen",
    title: "The screen",
    lead: "What is where during a run.",
    points: [
      "Your character",
      "Scores",
      "Today's goals and tasks",
      "Map and camera buttons",
      "Chat and notices",
      "Menu",
      "Day and time",
    ],
    numbered: true,
    diagram: "screen",
  },
  {
    id: "controls",
    title: "Controls",
    lead: "Click or tap the floor to walk, and a person or thing to use it.",
    points: [
      "<!--pc-->Right-drag turns the camera, and the wheel zooms.<!--/pc-->",
      "<!--pc-->WASD or arrows move, F uses, and Esc opens the Menu.<!--/pc-->",
      "<!--pc-->Eye button: first person.<!--/pc-->",
      "<!--phone-->Drag to turn the camera, and pinch with two fingers to zoom.<!--/phone-->",
      "<!--phone-->Eye button: first person. Left thumb moves, right thumb looks.<!--/phone-->",
      "Overhead: ! new, ⚑ a task goal, i to read, {mark} your {station}.",
    ],
    diagram: "marks",
  },
  {
    id: "tasks",
    title: "{tasks}",
    lead: "Quizzes, minigames, and errands, each with a deadline.",
    points: [
      "A red ! on the Menu: a task waits in {tasks}<!--pc--> (key T)<!--/pc-->.",
      "Whoever gave you a task offers Start now.",
      "Stuck? Press the lightbulb for a hint. It is back in 4 hours.",
      "Auto play in {tasks} plays for the objectives. Nothing is recorded.",
      "Epics are task chains: finish one step to open the next.",
    ],
    diagram: "tasks",
  },
  {
    id: "talk",
    title: "People",
    lead: "Click or tap a person to talk. To chat, use the Menu<!--pc--> or Enter<!--/pc-->.",
    points: [
      "Work talk: each bar shows how likely you gain (+) or lose (−) Reputation.",
      "Questions are timed: no answer picks one at random. Abandon is the only way out.",
      "Get to know: each answer shows its color odds and a gain or loss.",
      "Short of a goal? Meet the day's others, and then people offer favors.",
    ],
    diagram: "talk",
  },
  {
    id: "points",
    title: "EP and PP",
    lead: "PP (productivity points) is your score. EP (experience points) buys perks.",
    points: [
      "Perks are bonus abilities. Where a world has them, every submitted task pays EP, which you keep.",
      "PP counts for this run only. A poor result can cost you.",
      "Pass the week and your Reputation is added to EP and PP.",
      "Completion shows how much of a world's PP you have earned.",
    ],
    diagram: "points",
  },
  {
    id: "calendar",
    title: "{calendar} and meetings",
    lead: "Open the Menu, then {calendar}<!--pc--> (key C)<!--/pc-->.",
    points: [
      "Accept an invite ({inbox} or a person) to add a meeting. Meetings can overlap.",
      "Join by being in the room in the first 15 minutes. You can teleport to its door once.",
      "You cannot close a meeting, only abandon it. You keep rewards for finished tasks.",
      "Meeting rooms have a purple calendar symbol on the maps.",
    ],
    diagram: "calendar",
  },
  {
    id: "access",
    title: "Locked doors and floors",
    lead: "Some open at a set time, on accepting a task, or after a good answer.",
    points: [
      "Walk up to a locked door, stairs, or elevator to see how it opens.",
      "Unlocks on a task shows what it opens. Every answer must be right.",
      "Red border or padlock: locked. Green: unlocked for the run.",
    ],
    diagram: "access",
  },
  {
    id: "explore",
    title: "Exploring",
    lead: "Look around: it pays.",
    points: [
      "In worlds with perks, new rooms and people pay EP.",
      "Sparkling things are collectibles: see {me}, then Collectibles.",
      "Some objects offer a minigame: EP once a day, and then practice.",
    ],
    diagram: "explore",
  },
];

/** {@link HELP_PAGES} as a PC or a phone reads them: only its own controls. */
export function helpPages(kind: ControlsKind): readonly HelpPage[] {
  return HELP_PAGES.map((p) => ({
    ...p,
    lead: forDevice(p.lead, kind),
    points: p.points.map((point) => forDevice(point, kind)).filter((point) => point !== ""),
  }));
}

/** The page index after moving `delta` pages (Back is -1, Next is +1), kept within the list. */
export function pageAfter(index: number, delta: number, count: number): number {
  return Math.min(Math.max(index + delta, 0), Math.max(count - 1, 0));
}
