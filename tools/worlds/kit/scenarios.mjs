/** The scenarios, their goals and endings, and the `.world` file that names every other one. */
import { DAYS } from "./common.mjs";

/** EP for a day's extra PP, by how hard the scenario is (story-worlds.md, "Bonus goals"). */
const BONUS_EP = { easy: 5, medium: 10, hard: 15, extreme: 20 };

/**
 * What the world's own bonus pays: a step under the extra PP, which asks for more, except for a
 * whole story cleared.
 */
const ownBonusEp = (goal, difficulty) =>
  goal.kind === "epic" ? BONUS_EP[difficulty] : Math.max(BONUS_EP.easy, BONUS_EP[difficulty] - 5);

/** The line about tomorrow: every day but the last has one. */
function teaserOf(s, d, n) {
  if (n === s.days.length - 1) return {};
  if (!d.teaser) throw new Error(`${s.id}: day ${String(n + 1)} has no teaser`);
  return { teaser: d.teaser };
}

/** What a day asks for. */
const objectivesOf = (world, s) =>
  s.days.map((d, n) => ({
    day: DAYS[n],
    goals: d.goals,
    ...(d.pick ? { pick: d.pick } : {}),
    ...teaserOf(s, d, n),
    // Every world asks for more work as a bonus, and for one thing that is its own.
    bonus: [
      { kind: "pp", min: d.bonus, ep: BONUS_EP[s.difficulty] },
      ...(world.bonus?.(s, d, n) ?? []).map((g) => ({
        ...g,
        ep: ownBonusEp(g, s.difficulty),
      })),
    ],
    checkIn: { at: "14:00" },
    goHome: { tasks: d.main.map((t) => t.id) },
  }));

/** Writes the characters, the rules every story world shares, and the scenarios. */
export function writeScenarios({ world, write, head, spot }) {
  const { scenarios } = world;
  write("cfg/gameplay-rules.json", {
    ...head("gameplay-rules", "Rules"),
    clock: { dayStart: "09:00", dayEnd: "17:00" },
    reputation: { start: 40, min: 0, max: 100 },
    meeting: { joinCutoffMinutes: 15, latestEnd: "16:30" },
  });
  write("cfg/perks.json", { ...head("perks", "Perks"), enabled: true, finishBonus: 0.2 });
  write("cfg/characters.json", {
    ...head("characters", "Characters"),
    version: 2,
    characters: world.characters,
    thoughts: world.thoughts,
  });

  write("cfg/scenarios.json", {
    ...head("scenarios", "Scenarios"),
    version: 3,
    scenarios: scenarios.map((s, i) => ({
      id: s.id,
      title: s.title,
      episode: s.episode,
      ...(i > 0 ? { requires: scenarios[i - 1].id } : {}),
      character: world.characters[0].id,
      startRoom: spot.at(world.startRoom),
      difficulty: s.difficulty,
      ...(s.networkStep === undefined ? {} : { networkStep: s.networkStep }),
      start: s.start,
      minReputation: s.minReputation,
      objectives: objectivesOf(world, s),
      carryOver: { percent: 25, max: 5 },
      intro: s.intro,
      config: {
        setup: "cfg/setup.json",
        furnishingLayout: "cfg/furnishings.json",
        playerSchedule: "cfg/player-schedule-setup.json",
        rules: "cfg/gameplay-rules.json",
        finishes: "cfg/building-finishes.json",
        access: "cfg/access.json",
        pictures: "cfg/pictures.json",
        endings: "cfg/endings.json",
        sounds: "cfg/sounds.json",
        collectibles: "cfg/collectibles.json",
        perks: "cfg/perks.json",
      },
    })),
  });
}

/** The goodbye said at an ending. */
function farewellOf(s, id) {
  const said = s.endings.farewells[id];
  if (!said) throw new Error(`${s.id}: the ending ${id} has no farewell`);
  const [personId, ...lines] = said;
  return { personId, lines };
}

/** Writes how each week can end. */
export function writeEndings({ world, write, head }) {
  write("cfg/endings.json", {
    ...head("endings", "Endings"),
    headlines: [
      ...world.scenarios.flatMap((s) =>
        s.endings.headlines.map(([hid, title, text, epM, ppM, choice]) => ({
          id: hid,
          scenarios: [s.id],
          title,
          text,
          epMultiplier: epM,
          ppMultiplier: ppM,
          farewell: farewellOf(s, hid),
          ...(choice
            ? { when: [{ kind: "choice", promptId: s.endings.promptId, choiceId: choice }] }
            : {}),
        })),
      ),
    ],
    lines: world.scenarios.flatMap((s) => [
      ...s.epics.map((e) => ({
        id: `line-${e.id}`,
        scenarios: [s.id],
        text: e.ending,
        when: [{ kind: "epic", epicId: e.id }],
      })),
      {
        id: `${s.id}-high`,
        scenarios: [s.id],
        text: s.endings.high,
        when: [{ kind: "reputation", min: 70 }],
      },
      { id: `${s.id}-last`, scenarios: [s.id], text: s.endings.last },
    ]),
  });
}

/** Writes the `.world` file. */
export function writePackage({ name, world, write }) {
  write(`${name}.world`, {
    format: "9to5-world",
    version: 3,
    simplename: "Package",
    ...world.meta,
    blueprint: "bp/blueprint.json",
    library: {
      furnishingBank: "lib/furnishing-bank.json",
      decorationBank: "lib/decoration-bank.json",
      imageBank: "lib/image-bank.json",
      peopleBank: "lib/people-bank.json",
      dialogueBank: "lib/dialogue-bank.json",
      questionBank: "lib/question-bank.json",
      triviaBank: "lib/trivia-bank.json",
      taskBank: "lib/task-bank.json",
      scheduleBank: "lib/schedule-bank.json",
      audioBank: "lib/audio-bank.json",
    },
    characters: "cfg/characters.json",
    scenarios: "cfg/scenarios.json",
  });
}
