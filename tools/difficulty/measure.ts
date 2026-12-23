/** Plays a world many times and prints where the time goes (docs/engineering/simulated-playtesting.md). */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadPackage, type World } from "../../src/workweek";
import { PLAYERS, type Player } from "./players";
import { playWeek, type Day, type Minutes, type Week } from "./week";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri"];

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
 * helpCooldownHours), to try numbers before they go into a world.
 */
function load(dir: string, scenarioId: string, characterId: string | undefined, patch: object) {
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
  return result.world;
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

function report(player: Player, weeks: ReadonlyMap<string, readonly Week[]>): string {
  const all = [...weeks.values()].flat();
  const days = DAY_NAMES.map((n, i) =>
    dayRow(
      n,
      all.flatMap((w) => w.days[i] ?? []),
    ),
  );
  const characters = [...weeks].map(([character, list]) => [
    character,
    whole(mean(list.map((w) => w.days.reduce((s, d) => s + free(d.minutes), 0)))),
    share(list.map((w) => !w.lost && w.days.every((d) => d.passed))),
    share(list.map((w) => w.lost)),
    ...DAY_NAMES.map((_, i) => share(list.map((w) => w.days[i]?.passed ?? false))),
    whole(mean(list.map((w) => w.pp))),
    whole(mean(list.map((w) => w.reputation))),
  ]);
  return [
    `### ${player.id} player (${String(all.length)} weeks)`,
    table(HEAD, days),
    table(
      [
        "Character",
        "Idle per week",
        "Every day passed",
        "Below minimum",
        ...DAY_NAMES,
        "PP",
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
    },
  });
  const dir = resolve(positionals[0] ?? "content/themed/topple-and-co");
  const seeds = Number(values.seeds);
  const patch = values.patch === undefined ? {} : (json(values.patch) as object);
  const players = PLAYERS.filter((p) => values.players.split(",").includes(p.id));
  const { scenarios, characters } = idsOf(dir);
  for (const scenario of scenarios) {
    const loaded = characters.map((a): [string, World] => [
      a ?? "-",
      load(dir, scenario.id, a, patch),
    ]);
    console.log(`\n## ${scenario.id} (game minutes; a day has 480)\n`);
    for (const player of players) {
      const weeks = new Map(
        loaded.map(([character, world]) => [
          character,
          Array.from({ length: seeds }, (_, i) => playWeek(world, i + 1, player)),
        ]),
      );
      console.log(`${report(player, weeks)}\n`);
    }
  }
}
