/** Plays a world many times and prints where the time goes (docs/engineering/simulated-playtesting.md). */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  loadPackage,
  maxPp,
  dayCount as dayCountOf,
  offeredPerks,
  type PerkId,
  type World,
} from "../../src/workweek";
import { PLAYERS, type Player } from "./players";
import { playWeek, type Day, type Minutes, type Week } from "./week";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/** Game minutes of a workday. */
const DAY_LENGTH = 480;

interface Ids {
  readonly scenarios: { id: string }[];
  readonly characters: (string | undefined)[];
}

const json = (path: string): unknown => JSON.parse(readFileSync(path, "utf8")) as unknown;

function idsOf(dir: string): Ids {
  const scenarios = (json(`${dir}/cfg/scenarios.json`) as { scenarios: { id: string }[] })
    .scenarios;
  const file = `${dir}/cfg/characters.json`;
  const characters = existsSync(file)
    ? (json(file) as { characters: { id: string }[] }).characters.map((a) => a.id)
    : [undefined];
  return { scenarios, characters };
}

/**
 * The world as played; `patch` replaces fields of the scenario (objectives, start,
 * minReputation), to try numbers before they go into a world.
 */
function load(
  dir: string,
  scenarioId: string,
  characterId: string | undefined,
  patch: object,
  perks: readonly string[],
): World {
  const name = dir.split("/").filter(Boolean).pop() ?? "";
  const read = (path: string): unknown => {
    const data = json(`${dir}/${path}`);
    if (path !== "cfg/scenarios.json") return data;
    const file = data as { scenarios: { id: string }[] };
    const scenarios = file.scenarios.map((v) => (v.id === scenarioId ? { ...v, ...patch } : v));
    return { ...file, scenarios };
  };
  const result = loadPackage(read, `${name}.world`, {
    asset: (p) => (existsSync(`${dir}/${p}`) ? readFileSync(`${dir}/${p}`) : undefined),
    now: "2000-01-01T00:00:00.000Z",
    appVersion: "difficulty",
    scenarioId,
    ...(characterId === undefined ? {} : { characterId }),
  });
  if (!result.world || result.problems.length > 0) throw new Error(JSON.stringify(result.problems));
  return perks.length > 0 ? withPerks(result.world, perks) : result.world;
}

/** The EP it takes to enable these perks: each with the earlier tiers of its theme. */
function epNeeded(world: World, ids: readonly string[]): number {
  const offered = offeredPerks(world.files.perks);
  const chosen = offered.filter((p) => ids.includes(p.id));
  return offered
    .filter((o) => chosen.some((c) => c.theme === o.theme && (o.tier < c.tier || o.id === c.id)))
    .reduce((sum, p) => sum + p.cost, 0);
}

/** The world as a run with these perks equipped plays it: at most one per tier. */
function withPerks(world: World, ids: readonly string[]): World {
  const offered = offeredPerks(world.files.perks);
  const chosen = ids.map((id) => {
    const perk = offered.find((p) => p.id === id);
    if (!perk) throw new Error(`The world does not offer the perk "${id}".`);
    return perk;
  });
  if (new Set(chosen.map((p) => p.tier)).size !== chosen.length)
    throw new Error("A run wears at most one perk per tier.");
  if (!world.scenario) throw new Error("The world has no scenario.");
  return { ...world, scenario: { ...world.scenario, perks: ids as readonly PerkId[] } };
}

const mean = (list: readonly number[]): number =>
  list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

/** The value a share `q` of the runs stay under. */
const at = (list: readonly number[], q: number): number =>
  [...list].sort((a, b) => a - b)[Math.round(q * (list.length - 1))] ?? 0;

const free = (m: Minutes): number => m.forMail + m.forMeeting + m.forDoor + m.leftOver;
const whole = (n: number): string => String(Math.round(n));
const share = (list: readonly boolean[]): string => `${whole(100 * mean(list.map(Number)))}%`;
const row = (cells: readonly string[]): string => `| ${cells.join(" | ")} |`;
const table = (head: readonly string[], rows: readonly string[][]): string =>
  [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");

function dayRow(name: string, days: readonly Day[]): string[] {
  const avg = (of: (d: Day) => number): string => whole(mean(days.map(of)));
  const idle = days.map((d) => free(d.minutes));
  const margins = days.flatMap((d) => (d.margin === undefined ? [] : [d.margin]));
  return [
    name,
    avg((d) => d.minutes.walking),
    avg((d) => d.minutes.meetings),
    avg((d) => d.minutes.forMail),
    avg((d) => d.minutes.forMeeting),
    avg((d) => d.minutes.forDoor),
    avg((d) => d.minutes.leftOver),
    `${whole(mean(idle))} (${whole(at(idle, 0.1))}–${whole(at(idle, 0.9))})`,
    mean(days.map((d) => d.tasks)).toFixed(1),
    mean(days.map((d) => d.talks)).toFixed(1),
    margins.length ? mean(margins).toFixed(2) : "",
    share(days.map((d) => d.passed)),
  ];
}

const HEAD = [
  "Day",
  "Walking",
  "Meetings",
  "Wait mail",
  "Wait meeting",
  "Wait door",
  "Left over",
  "Idle (10th–90th)",
  "Tasks",
  "Talks",
  "Margin",
  "Passed",
];

/** A week's share of the max PP, as the game's Completion counts it. */
const completion = (w: Week, max: number): number =>
  max > 0 ? Math.floor((100 * Math.max(0, Math.min(w.total, max))) / max) : 0;

function report(
  player: Player,
  weeks: ReadonlyMap<string, readonly Week[]>,
  dayCount: number,
  maxes: ReadonlyMap<string, number>,
): string {
  const all = [...weeks.values()].flat();
  const names = DAY_NAMES.slice(0, dayCount);
  const idleOf = (w: Week): number => w.days.reduce((s, d) => s + free(d.minutes), 0);
  const done = [...weeks].flatMap(([c, list]) => list.map((w) => completion(w, maxes.get(c) ?? 0)));
  const summary = [
    `Idle: ${whole((100 * mean(all.map(idleOf))) / (DAY_LENGTH * dayCount))} % of the week.`,
    `Every day passed: ${share(all.map((w) => !w.lost && w.days.every((d) => d.passed)))}.`,
    `Completion: ${whole(mean(done))} % (best ${String(Math.max(...done))} %).`,
  ].join(" ");
  const days = names.map((n, i) =>
    dayRow(
      n,
      all.flatMap((w) => w.days[i] ?? []),
    ),
  );
  const characters = [...weeks].map(([character, list]) => [
    character,
    whole(mean(list.map(idleOf))),
    share(list.map((w) => !w.lost && w.days.every((d) => d.passed))),
    share(list.map((w) => w.lost)),
    ...names.map((_, i) => share(list.map((w) => w.days[i]?.passed ?? false))),
    whole(mean(list.map((w) => w.pp))),
    `${whole(mean(list.map((w) => completion(w, maxes.get(character) ?? 0))))}%`,
    whole(mean(list.map((w) => w.reputation))),
  ]);
  return [
    `### ${player.id} player (${String(all.length)} weeks)`,
    summary,
    table(HEAD, days),
    table(
      [
        "Character",
        "Idle per week",
        "Every day passed",
        "Below minimum",
        ...names,
        "PP",
        "Completion",
        "Reputation",
      ],
      characters,
    ),
  ].join("\n\n");
}

/** The command: reads the arguments, plays and prints the tables. */
export function main(argv: readonly string[]): void {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: {
      seeds: { type: "string", default: "20" },
      players: { type: "string", default: PLAYERS.map((p) => p.id).join(",") },
      patch: { type: "string" },
      perks: { type: "string" },
      scenario: { type: "string" },
      all: { type: "boolean", default: false },
    },
  });
  const dir = resolve(positionals[0] ?? "content/story/topple-and-co");
  const seeds = Number(values.seeds);
  const patch = values.patch === undefined ? {} : (json(values.patch) as object);
  const perks = (values.perks ?? "").split(",").filter(Boolean);
  const players = PLAYERS.filter((p) => values.players.split(",").includes(p.id));
  const { scenarios, characters } = idsOf(dir);
  const wanted = values.scenario;
  for (const scenario of scenarios.filter((s) => wanted === undefined || s.id === wanted)) {
    const loaded = characters.map((a): [string, World] => [
      a ?? "-",
      load(dir, scenario.id, a, patch, perks),
    ]);
    const maxes = new Map(loaded.map(([c, w]) => [c, w.scenario ? maxPp(w.files, w.scenario) : 0]));
    const dayCount = dayCountOf(loaded[0]?.[1].files ?? {});
    const setup = `${values.all ? "all work" : "objectives only"}; perks: ${perks.join(", ") || "none"}`;
    const world = loaded[0]?.[1];
    const ep = perks.length > 0 && world ? ` (${String(epNeeded(world, perks))} EP to enable)` : "";
    console.log(`\n## ${scenario.id} (${setup}${ep}; game minutes, a day has 480)\n`);
    for (const player of players) {
      const weeks = new Map(
        loaded.map(([character, world]) => [
          character,
          Array.from({ length: seeds }, (_, i) => playWeek(world, i + 1, player, values.all)),
        ]),
      );
      console.log(`${report(player, weeks, dayCount, maxes)}\n`);
    }
  }
}
