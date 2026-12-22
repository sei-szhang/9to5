/** The diagram each Help! page shows (`diagrams/<name>.mmd`). */
export type HelpDiagram = "flow" | "controls" | "tasks" | "points" | "calendar" | "access";

/** One page of the Help! manual. */
export interface HelpPage {
  readonly id: string;
  readonly title: string;
  /** A short lead line. */
  readonly lead: string;
  /** Short bullet points. */
  readonly points: readonly string[];
  readonly diagram: HelpDiagram;
}

/**
 * The pages of the Help! app, in order. Add a page here for every new feature (and a diagram key
 * with its Mermaid source in `diagrams/` when a picture helps): docs/playtest-harness.md says so.
 */
export const HELP_PAGES: readonly HelpPage[] = [
  {
    id: "objective",
    title: "Objective and flow",
    lead: "Work 9 to 5, Monday to Friday, and score as many points as you can.",
    points: [
      "Get tasks from your Inbox and coworkers, and finish them on time.",
      "Talk to coworkers to build Reputation (unlocks better work) and social capital.",
      "At 5 PM you see a scorecard, then a new day starts.",
      "Some days have objectives: miss them and the run ends.",
    ],
    diagram: "flow",
  },
  {
    id: "controls",
    title: "Controls",
    lead: "Click or tap to walk and to use things.",
    points: [
      "Keys: Esc Menu, M map, T tasks, C calendar, P people, H character sheet, Enter chat, G settings.",
      "Eye button: first person (A/D turn). Chat reaches whoever you face.",
      "On the map, click a room, door or person for details or to go there.",
      "Overhead: ! is something new, ? finishes a task, @ is your computer.",
    ],
    diagram: "controls",
  },
  {
    id: "tasks",
    title: "Tasks",
    lead: "Quizzes, minigames and errands, each with a deadline.",
    points: [
      "Press T for your tasks. Closing a task window does not abandon it.",
      "Stuck? Task Help Request gives a hint, then cools down.",
      "Errand items show in your Inventory (H).",
      "Epics are task chains: finish one step to open the next.",
    ],
    diagram: "tasks",
  },
  {
    id: "points",
    title: "EP and PP",
    lead: "Every submitted task pays EP. PP depends on how well you did.",
    points: [
      "EP carries over between runs, even for wrong answers.",
      "PP is your score for this run. A poor result can cost you.",
      "Your best PP and furthest day are kept for each variant.",
    ],
    diagram: "points",
  },
  {
    id: "calendar",
    title: "Calendar and meetings",
    lead: "Press C for your Calendar.",
    points: [
      "Accept an invite (Inbox or coworker) to add a meeting. Meetings can overlap.",
      "Join by being in the room in the first 15 minutes. You can teleport to its door once.",
      "You cannot close a meeting, only abandon it. You keep rewards for finished tasks.",
      "Meeting rooms have a purple calendar symbol on the maps.",
    ],
    diagram: "calendar",
  },
  {
    id: "access",
    title: "Locked doors and floors",
    lead: "Some open at a set time, others after a good task or talk answer.",
    points: [
      "Walk up to a locked door, stairs or elevator to see how it opens.",
      "Unlocks on a task shows what it opens. Every answer must be right.",
      "Red padlock on the map: locked. Green: unlocked for the rest of the run.",
    ],
    diagram: "access",
  },
];

/** The page index after moving `delta` pages (Back is -1, Next is +1), kept within the list. */
export function pageAfter(index: number, delta: number, count: number): number {
  return Math.min(Math.max(index + delta, 0), Math.max(count - 1, 0));
}
