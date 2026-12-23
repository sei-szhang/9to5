/** Plays a scenario many times and prints where the time goes (docs/engineering/simulated-playtesting.md). */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadPackage, type Scenario } from "../../src/workweek";
import { PLAYERS, type Player } from "./players";
import { playWeek, type Day, type Minutes, type Week } from "./week";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri"];

interface Ids {
  readonly variants: { id: string }[];
  readonly avatars: (string | undefined)[];
}

const json = (path: string): unknown => JSON.parse(readFileSync(path, "utf8")) as unknown;

function idsOf(dir: string): Ids {
  const variants = (json(`${dir}/cfg/variants.json`) as { variants: { id: string }[] }).variants;
  const file = `${dir}/cfg/avatars.json`;
  const avatars = existsSync(file)
    ? (json(file) as { avatars: { id: string }[] }).avatars.map((a) => a.id)
    : [undefined];
  return { variants, avatars };
}

/**
 * The scenario as played; `patch` replaces fields of the variant (objectives, start,
 * helpCooldownHours), to try numbers before they go into a scenario.
 */
function load(dir: string, variantId: string, avatarId: string | undefined, patch: object) {
  const name = dir.split("/").filter(Boolean).pop() ?? "";
  const read = (path: string): unknown => {
    const data = json(`${dir}/${path}`);
    if (path !== "cfg/variants.json") return data;
    const file = data as { variants: { id: string }[] };
    const variants = file.variants.map((v) => (v.id === variantId ? { ...v, ...patch } : v));
    return { ...file, variants };
  };
  const result = loadPackage(read, `${name}.scnr`, {
    asset: (p) => (existsSync(`${dir}/${p}`) ? readFileSync(`${dir}/${p}`) : undefined),
    now: "2000-01-01T00:00:00.000Z",
    appVersion: "difficulty",
    variantId,
    ...(avatarId === undefined ? {} : { avatarId }),
  });
  if (!result.scenario || result.problems.length > 0)
    throw new Error(JSON.stringify(result.problems));
  return result.scenario;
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
  const avatars = [...weeks].map(([avatar, list]) => [
    avatar,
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
        "Avatar",
        "Idle per week",
        "Every day passed",
        "Below minimum",
        ...DAY_NAMES,
        "PP",
        "Reputation",
      ],
      avatars,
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
  const dir = resolve(positionals[0] ?? "content/premade/launch-week");
  const seeds = Number(values.seeds);
  const patch = values.patch === undefined ? {} : (json(values.patch) as object);
  const players = PLAYERS.filter((p) => values.players.split(",").includes(p.id));
  const { variants, avatars } = idsOf(dir);
  for (const variant of variants) {
    const loaded = avatars.map((a): [string, Scenario] => [
      a ?? "-",
      load(dir, variant.id, a, patch),
    ]);
    console.log(`\n## ${variant.id} (game minutes; a day has 480)\n`);
    for (const player of players) {
      const weeks = new Map(
        loaded.map(([avatar, scenario]) => [
          avatar,
          Array.from({ length: seeds }, (_, i) => playWeek(scenario, i + 1, player)),
        ]),
      );
      console.log(`${report(player, weeks)}\n`);
    }
  }
}
