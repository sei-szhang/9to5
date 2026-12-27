/**
 * The text behind **Copy AI instructions** (SCR-380). The schema and the example in the zip say
 * what the JSON looks like, so nothing here repeats fields, limits or version numbers. A prompt only
 * says what to ask the person and the few rules a JSON Schema cannot check. Words in double quotes
 * must exist in a schema; `ai-pack.test.ts` checks that.
 */
import { infoOf, type FormatInfo } from "./formats";

const BLUEPRINT = "9to5-blueprint";

/** Rules across objects or files, which no schema can check. Formats without one need none. */
export const RULES: Readonly<Partial<Record<string, readonly string[]>>> = {
  "9to5-world": [
    "The .world is named after its folder and lists every other file by its path in that folder.",
  ],
  [BLUEPRINT]: [
    "Meters, one frame for all floors: origin at the building's top-left corner, x right, y down. Things stacked above each other share x and y.",
    'Walls run unbroken across doors. A door\'s "at" is on a wall and an "opening" is on the edge two spaces share. Each connects exactly the two spaces it touches, or one space and "outside" through an exterior wall.',
    "Spaces do not overlap each other or a void.",
    "Ids are unique. Each floor and everything on it starts with that floor's f<number>- prefix, stairs and elevators with the first floor they serve, the building with fb-.",
    'Floors and spaces have a "label" (room number, else name) and may add a "description" that does not repeat it.',
    'Title case them and the building\'s "name"; no floor has two spaces alike.',
    'An "elevator-door" joins the car (the space holding the elevator stop) to a space on the same floor.',
    'A stairs stop is inside a space of "type" "stair". The game draws the steps.',
    "Every space is reachable from a start with all doors open. Locks do not go in the blueprint; the Access element of the Manifest has them.",
  ],
  "9to5-furnishing-bank": [
    "Use only model files the current bank already names; do not invent asset paths.",
  ],
  "9to5-people-bank": ['In every range "min" is not above "max".'],
  "9to5-question-bank": [
    'In each "reputation" answer the reward and penalty "percent" add up to 100.',
  ],
  "9to5-task-bank": [
    'A pool has at least as many items as the task draws. "requires" makes no circle and is never used on a meeting task; a required task is offered before the one that waits for it.',
    // The levels are built into the game (SCR-760), so an AI spends nothing on them.
    'Write no minigame levels: a minigame task only names a "gameType" and a "difficulty".',
  ],
  "9to5-schedule-bank": [
    "Meetings run only trivia or minigame tasks.",
    '"briefing": per step id, why, from the sender.',
  ],
  "9to5-trivia-bank": ["Each question has one clearly right answer."],
  "9to5-setup": [
    "NPCs stand inside their space; a walk can go to other floors linked by stairs or an elevator. An NPC a task sends the player to does not walk.",
  ],
  "9to5-furnishing-layout": [
    'Furniture fits inside its room without overlapping, leaves doors clear and can be walked up to. At least one workstation is "canStart".',
  ],
  "9to5-player-schedule-setup": [
    "Lists of days hold Monday up to the world's last day, in order. Deadlines are by 17:00 and after the offer. Meetings end in time under the gameplay rules.",
  ],
  "9to5-building-finishes": ["A window goes on an exterior wall, clear of doors."],
  "9to5-image-bank": [
    'Draw each picture yourself as SVG text in "svg", with a viewBox: flat shapes and short text, no scripts and no links.',
  ],
  "9to5-picture-layout": [
    "A wall picture fits on one side of its room, clear of doors, windows and other pictures.",
    'Give a picture a "popup" only when there is something worth reading, such as a clue.',
  ],
  "9to5-collectibles": [
    'Hide each one out of plain sight; its "hint" points the way without saying exactly where.',
  ],
  "9to5-audio-bank": ['Make no audio: name files audio/<id>.mp3 and describe the sound in "mood".'],
  "9to5-access": [
    "A locked door starts closed. Never put the only way to open a lock behind that same lock.",
  ],
  "9to5-scenarios": [
    "Each start room has a starting point (a canStart workstation: a computer, or the world's own object) a run can start at, placed by the Furnishings element of the Manifest.",
    'A world whose starting point is not a computer says so in "startingPoint" of the .world, and its own texts use those words.',
  ],
};

/** The wording for a world's parts: it has sections, and sections hold elements. */
const SECTIONS =
  "A world has three sections, and each section holds elements (JSON files): Blueprint (the building, in bp/), Library (shared content, in lib/) and Manifest (how a scenario uses it, in cfg/).";

const SECTION_NAMES = { blueprint: "Blueprint", library: "Library", manifest: "Manifest" } as const;
const sectionOf = (info: FormatInfo): string =>
  info.group === "package" ? "" : `, ${SECTION_NAMES[info.group]}`;

const rulesOf = (format: string): string[] => (RULES[format] ?? []).map((r) => `- ${r}`);

const SCHEMA_RULE =
  'Follow the schema exactly, including its "format" and "version". Add no fields it does not have.';
const CHECK = "I check it with Validate JSON in 9to5 and will paste any problems back to you.";

/** The project's rules on what a world may show (NFR-USE-01, 02). */
const SAFETY =
  "No violence or harm, and no real person (name, likeness, voice or details) without their consent.";

/** For an older file, which matters most for a large blueprint. */
const UPDATE =
  "If current/ is older than the schema, bring it up to date: keep its ids and content, change only what the schema and these rules require, and tell me what you changed. If it is too large to return whole, give me a short script that makes the changes instead.";

/** Instructions for one file of a world. */
export function fileInstructions(info: FormatInfo): string {
  const blueprint = info.format === BLUEPRINT;
  return [
    `Help me create or update the ${info.label} element of a 9to5 world (a game about a work week in an office): ${info.about}.`,
    SECTIONS,
    "",
    "The attached zip has:",
    "- schema/: what the JSON must follow",
    "- example/: a valid sample. Copy its structure, not its content.",
    "- current/: my element as it is now, and the elements it refers to, where they exist",
    "",
    "Before writing, ask me whatever is not already clear, in one short message:",
    "- Should you extend or change the current one, or start a new one?",
    ...(blueprint
      ? [
          "- Do you have my floor plans (images or PDFs), or should you invent the building? Which floors?",
          "- What known dimension sets the scale?",
        ]
      : ["- What experience do I want: setting, tone, difficulty, how much content?"]),
    "",
    "Then write it:",
    `- ${SCHEMA_RULE}`,
    `- ${SAFETY}`,
    "- Refer only to ids that exist in current/, or that you create.",
    ...rulesOf(info.format),
    ...(blueprint
      ? [
          '- Do not invent rooms, stairs or doors to clear a problem. Put assumptions in "note" or "uncertain".',
        ]
      : []),
    `- ${UPDATE}`,
    "- Otherwise return the complete JSON file of this element.",
    "",
    CHECK,
  ].join("\n");
}

/** Instructions for a whole world; `order` lists the formats so that ids exist before use. */
export function worldInstructions(order: readonly string[]): string {
  const steps = order.flatMap((format, i) => {
    const info = infoOf(format);
    if (!info) return [];
    return [
      `${String(i + 1)}. ${info.label} (${format}${sectionOf(info)}): ${info.about}`,
      ...(RULES[format] ?? []).map((r) => `   - ${r}`),
    ];
  });
  return [
    "Help me create or update a 9to5 world (a game about a work week in an office): a folder with one <name>.world that lists its elements.",
    SECTIONS,
    "",
    "The attached zip has:",
    "- schema/: what each JSON file must follow",
    "- example/: a valid sample of each. Copy the structure, not the content.",
    "- current/: my world's elements as they are now, if any",
    "- BEST-PRACTICES.md: how to design a good world. Read it first.",
    "- CHALLENGE.md: for a Challenge only.",
    "",
    "Before writing, ask me whatever is not already clear, in one short message:",
    "- Should you extend or change the current world, or start a new one?",
    "- What experience do I want: workplace, player's role, tone, difficulty, how much content?",
    "- If the building is new: do you have my floor plans, or should you invent it?",
    "",
    "For a new world, show me the one-page design from BEST-PRACTICES.md first and wait for my approval. At the end, go through its checklist with me.",
    "",
    "Write the elements in this order, because later ones use ids from earlier ones:",
    ...steps,
    "",
    "For every element (one JSON file each):",
    `- ${SCHEMA_RULE}`,
    `- ${SAFETY}`,
    `- ${UPDATE}`,
    "- Otherwise return each new or changed element complete, with its path in the folder.",
    "",
    CHECK,
  ].join("\n");
}
