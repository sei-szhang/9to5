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
    title: "Objective and flow",
    lead: "Work 9 to 5, Monday to Friday, and score as many points as you can.",
    points: [
      "Get tasks from your Inbox and colleagues, and finish them on time.",
      "Talk to colleagues to build Reputation and social capital. Their types differ.",
      "At 5 PM you see a scorecard, then a new day starts.",
      "Some days have objectives: miss them and the run ends.",
    ],
    diagram: "flow",
  },
  {
    id: "screen",
    title: "The screen",
    lead: "What is where during a run.",
    points: [
      "Your character (H)",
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
    lead: "Click or tap to walk and to use things.",
    points: [
      "Keys: Esc Menu, M map, T tasks, C calendar, P people, H me, G settings.",
      "WASD moves, right-drag turns, wheel zooms. Eye button: first person.",
      "On the map, click a room or person to go there.",
      "Overhead: ! new, ? finishes a task, @ your computer.",
    ],
    diagram: "marks",
  },
  {
    id: "tasks",
    title: "Tasks",
    lead: "Quizzes, minigames and errands, each with a deadline.",
    points: [
      "Press T for your tasks. A colleague who gave one offers Start now.",
      "Stuck? Use help, or Hint on the task list. Both cool down.",
      "Auto play in Tasks plays for the objectives. Nothing is recorded.",
      "Epics are task chains: finish one step to open the next.",
    ],
    diagram: "tasks",
  },
  {
    id: "talk",
    title: "Colleagues",
    lead: "Click a colleague to talk, or press Enter to chat.",
    points: [
      "Work talk: each bar shows the chance to gain (▲) or lose (▼) Reputation.",
      "Questions are timed: no answer picks one at random. Abandon is the only way out.",
      "Test social interaction: a type gains most in the colors it shows.",
      "With an AI model, one chat a day with each also counts.",
    ],
    diagram: "talk",
  },
  {
    id: "points",
    title: "EP and PP",
    lead: "Every submitted task pays EP. PP depends on how well you did.",
    points: [
      "EP carries over between runs, even for wrong answers.",
      "PP is your score for this run. A poor result can cost you.",
      "Your best PP and furthest day are kept for each scenario.",
    ],
    diagram: "points",
  },
  {
    id: "calendar",
    title: "Calendar and meetings",
    lead: "Press C for your Calendar.",
    points: [
      "Accept an invite (Inbox or colleague) to add a meeting. Meetings can overlap.",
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
      "Walk up to a locked door, stairs or elevator to see how it opens.",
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
      "Each new room pays EP. The map shows how much of a floor is left.",
      "Sparkling things are collectibles: see Me, then Collectibles.",
      "Some objects offer a minigame: EP once a day, then practice.",
    ],
    diagram: "explore",
  },
];

/** The page index after moving `delta` pages (Back is -1, Next is +1), kept within the list. */
export function pageAfter(index: number, delta: number, count: number): number {
  return Math.min(Math.max(index + delta, 0), Math.max(count - 1, 0));
}
