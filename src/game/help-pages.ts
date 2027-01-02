import { forDevice, type ControlsKind } from "./device-text";

/** The picture each Help! page shows: a diagram or an in-game screenshot (see HelpApp). */
export type HelpDiagram =
  | "flow"
  | "screen"
  | "marks"
  | "tasks"
  | "talk"
  | "points"
  | "calendar"
  | "access"
  | "explore"
  | "tips";

/** One bullet: a line, or a line with sub-points under it. */
export type HelpPoint = string | { readonly text: string; readonly sub: readonly string[] };

/** One page of the Help! manual. */
export interface HelpPage {
  readonly id: string;
  readonly title: string;
  /** A short lead line. */
  readonly lead: string;
  /** Short bullet points. */
  readonly points: readonly HelpPoint[];
  /** The points are numbered, to match the numbers on the picture. */
  readonly numbered?: true;
  readonly diagram: HelpDiagram;
}

/**
 * The pages of the Help! app, in order, written like a video game manual for a new player. Add a
 * line for every new feature (a new page needs a picture key: a Mermaid flow in `diagrams/`, or a
 * screenshot taken by tools/screenshots.mjs): docs/engineering/playtest-harness.md says so.
 */
export const HELP_PAGES: readonly HelpPage[] = [
  {
    id: "objective",
    title: "Your goal",
    lead: "Get through the work week, up to five days, with a high score.",
    points: [
      "Your score is PP (productivity points), earned mostly from tasks.",
      "Each day, meet its objectives by 5 PM.",
      "Miss one and the run ends. You can try that day again.",
      "Bonus objectives are extra.",
    ],
    diagram: "flow",
  },
  {
    id: "screen",
    title: "The screen",
    lead: "Press the picture to see it larger.",
    points: [
      "You: character and mail",
      "Scores",
      "Today's goals and tasks",
      "Map and camera",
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
    lead: "Click or tap to walk, and to use a person or thing.",
    points: [
      "<!--pc-->Move: WASD or arrows. Use: F. Menu: Esc.<!--/pc-->",
      "<!--pc-->Camera: right-drag to turn, wheel to zoom.<!--/pc-->",
      "<!--pc-->Eye button: first person.<!--/pc-->",
      "<!--phone-->Camera: drag to turn, pinch to zoom.<!--/phone-->",
      "<!--phone-->Eye button: first person. Left thumb moves, right thumb looks.<!--/phone-->",
      {
        text: "Marks over people and things:",
        sub: ["! something new", "⚑ a task goal", "i something to read", "{mark} your {station}"],
      },
    ],
    diagram: "marks",
  },
  {
    id: "tasks",
    title: "Tasks",
    lead: "Quizzes, minigames, and errands, each with a deadline.",
    points: [
      "Get them from your Inbox and from people.",
      "A red ! on Menu: one is waiting in Tasks<!--pc--> (key T)<!--/pc-->.",
      "Once you start one, finish it. Past its deadline it expires.",
      "Stuck? The lightbulb gives a hint, then recharges for 4 game hours (about 3 minutes).",
      "Auto play (robot, in Tasks) works for you, but the run stops counting.",
    ],
    diagram: "tasks",
  },
  {
    id: "talk",
    title: "People",
    lead: "Click or tap a person to talk.",
    points: [
      {
        text: "Work talk: win or lose Reputation.",
        sub: ["Bars show your odds. Time out picks for you."],
      },
      {
        text: "Get to know: win or lose social capital.",
        sub: ["One question a person each run, with odds shown."],
      },
      {
        text: "Favor: a short errand that always pays.",
        sub: ["Offered once only these goals are left."],
      },
    ],
    diagram: "talk",
  },
  {
    id: "points",
    title: "Scores",
    lead: "Four things to watch.",
    points: [
      "PP (productivity points): your score for this run.",
      "Reputation: how your work is seen.",
      "Social capital: your standing, in four colors (Skill, Vibe, Power, and Rules).",
      "EP (experience points): yours to keep. Spend it on perks in Play, under Customize.",
      "Pass the week, and Reputation is added to PP and EP.",
    ],
    diagram: "points",
  },
  {
    id: "calendar",
    title: "Meetings",
    lead: "Open Menu, then Calendar<!--pc--> (key C)<!--/pc-->.",
    points: [
      "Accept an invite from your Inbox or a person.",
      "Be in the room within 15 minutes of the start. A red ! warns you.",
      "Teleport to its door from the Calendar, once.",
      "Stay to the end: a meeting cannot be left.",
    ],
    diagram: "calendar",
  },
  {
    id: "access",
    title: "Locked doors and floors",
    lead: "Walk up to one to see how it opens.",
    points: [
      {
        text: "A lock may open:",
        sub: ["at a set time", "with a task", "after a good answer"],
      },
      {
        text: "Its frame and map mark show:",
        sub: ["red: locked", "green: open this run"],
      },
      {
        text: "Doors to the outside:",
        sub: ["locked until you may leave early", "then use one to go home"],
      },
    ],
    diagram: "access",
  },
  {
    id: "explore",
    title: "Exploring",
    lead: "Look around: it pays.",
    points: [
      "New rooms and people pay EP, in worlds with perks.",
      "Sparkles are collectibles. Many hide by walls, so turn the camera.",
      "Some objects offer a minigame: play for EP once a day, or practice.",
    ],
    diagram: "explore",
  },
  {
    id: "tips",
    title: "Tips",
    lead: "Habits that make a week easier.",
    points: [
      "On the Map, pick a room or person, then Go here.",
      "Follow the ⚑ flags: they mark where your tasks go on.",
      "A red ! on Menu: something needs you.",
      "Read wall pictures for better answers.",
      "The clock stops in talks, tasks, and at your {station}.",
    ],
    diagram: "tips",
  },
];

/** Every line of a point: its own, then its sub-points. */
export function pointLines(point: HelpPoint): readonly string[] {
  return typeof point === "string" ? [point] : [point.text, ...point.sub];
}

/** {@link HELP_PAGES} as a PC or a phone reads them: only its own controls. */
export function helpPages(kind: ControlsKind): readonly HelpPage[] {
  const own = (lines: readonly string[]): string[] =>
    lines.map((line) => forDevice(line, kind)).filter((line) => line !== "");
  return HELP_PAGES.map((p) => ({
    ...p,
    lead: forDevice(p.lead, kind),
    points: p.points.flatMap((point): HelpPoint[] =>
      typeof point === "string"
        ? own([point])
        : [{ text: forDevice(point.text, kind), sub: own(point.sub) }],
    ),
  }));
}

/** The page index after moving `delta` pages (Back is -1, Next is +1), kept within the list. */
export function pageAfter(index: number, delta: number, count: number): number {
  return Math.min(Math.max(index + delta, 0), Math.max(count - 1, 0));
}
