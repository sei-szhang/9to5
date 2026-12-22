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
    lead: "Work from 9:00 to 5:00 each day, Monday to Friday, and finish the week with as many points as you can.",
    points: [
      "Your Inbox and your coworkers offer tasks. Accept the ones you can finish before their deadline.",
      "Complete tasks to earn EP (experience, kept for the scenario) and PP (performance, your score for this run).",
      "Talk to coworkers to build Reputation and social capital; a higher Reputation unlocks better work.",
      "At 5 PM a scorecard shows your day. The next morning starts again at your computer.",
    ],
    diagram: "flow",
  },
  {
    id: "controls",
    title: "Controls",
    lead: "Click to walk, drag to look, and press the keys below.",
    points: [
      "Click or tap the floor to walk there; click a computer, coworker, stairs or elevator to use it.",
      "WASD or the arrow keys move you; right-drag turns the camera; the mouse wheel zooms.",
      "Esc opens the Menu. M map, T tasks, C calendar, H character sheet, Enter chat, L log, G settings.",
      "On the map, click or tap a room, door, stairs or person for details and to walk there.",
      "Items you can use, like a supply shelf or your computer, have a USE label on the floor in front of them and a symbol on the maps.",
      "The eye button switches to first person, where A/D turn and the chat reaches whoever you face.",
    ],
    diagram: "controls",
  },
  {
    id: "tasks",
    title: "Tasks",
    lead: "A task is a small job with a deadline: a quiz, a puzzle or an errand.",
    points: [
      "Open the task list with T. Offers arrive by mail or from coworkers; read the reward before you accept.",
      "Accepted tasks stay active until you finish them, abandon them or their deadline passes.",
      "Stuck? Task Help Request lets you ask for a hint; it then needs a cooldown before you can ask again.",
      "Closing a task window does not abandon it. Reopen it from the task list.",
      "For errands, the character sheet (H) has an Inventory tab: what you carry, and when and where you picked up and delivered each item.",
      "Some tasks form an epic: finish one to open the next. The task list shows the epic with your progress, and finishing all of it can pay a reward. A step that is not open yet says what to do, and so do the people it involves.",
    ],
    diagram: "tasks",
  },
  {
    id: "points",
    title: "Earning EP and PP",
    lead: "Every submitted task pays EP. PP depends on how well you did.",
    points: [
      "EP is a fixed amount per task, even when the answer is wrong. It carries over between runs of a scenario.",
      "PP runs from a minimum to a maximum by quality; a poor result can even cost you.",
      "Answering coworkers well changes Reputation, and some work only opens at a high Reputation.",
      "Your best PP and the furthest day you reached are kept for each variant.",
    ],
    diagram: "points",
  },
  {
    id: "calendar",
    title: "Calendar and meetings",
    lead: "Meetings are on your Calendar: press C, or open it from the Menu, anywhere.",
    points: [
      "A meeting is on your calendar only once you accept it, either in your Inbox or from the coworker who invites you. You can accept until it stops Starting.",
      "Each entry shows the meeting, its room, time and length, its meeting tasks, the rewards they can pay, and when and from whom you accepted it. After attending, Result shows the EP and PP you earned.",
      "Meetings can overlap. Click a time on the calendar to list every meeting under it. You can only attend one at a time.",
      "Delete removes a meeting from your calendar for good.",
      "A meeting is Not started, then Starting for its first 15 minutes, then Started, then Done. When it starts, choose Details on the notification to open it. While it is starting you can teleport to the room's door once.",
      "Meeting rooms have a purple calendar symbol on the maps.",
      "To join, be in the room while the meeting is starting: walk in, or teleport to the door and step inside. No one can join later. Saying Not now puts you outside the door; walking back in asks again.",
      "A meeting runs its tasks one after another and cannot be closed, only abandoned. The clock stops while you are in it, then moves to the meeting's end. You keep the rewards of the tasks you finished.",
    ],
    diagram: "calendar",
  },
  {
    id: "access",
    title: "Locked doors and floors",
    lead: "Some doors and floors start locked. They open at a set time, or when you do a task well or give the right answer in a talk.",
    points: [
      "Walk up to a locked door, or try the stairs or elevator, to see when it opens and whether a task or talk can open it.",
      "A task that opens something says so under Unlocks, next to its EP and PP. A quiz needs every answer right and a puzzle must be solved; otherwise the door stays locked.",
      "In a work talk or meeting, some answers open a door when they pay off. The dialog says what opened or stayed locked.",
      "What you unlock stays unlocked for the rest of the run.",
      "The maps show a red padlock on a locked door you came across and a green one once it is unlocked. Locked floors are named on the floor buttons.",
    ],
    diagram: "access",
  },
];

/** The page index after moving `delta` pages (Back is -1, Next is +1), kept within the list. */
export function pageAfter(index: number, delta: number, count: number): number {
  return Math.min(Math.max(index + delta, 0), Math.max(count - 1, 0));
}
