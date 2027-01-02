/**
 * How many runs it takes to network with everyone (SCR-2670), by scenario. A run is modeled from the
 * game's own rules without walking: the character's starting social capital, every social question
 * of the week answered to push one capital up or down, and the favors that fill a day's social
 * goals. AI chat is left out. Runs are then picked greedily, each the character and push that adds
 * the most people.
 *
 *   npm run difficulty:network -- content/story/<name> [--seeds 25]
 */
import { existsSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {
  loadPackage,
  SOCIAL_AXES,
  WorkWeekRun,
  type SocialAxis,
  type World,
} from "../../src/workweek";

interface Push {
  readonly axis: SocialAxis;
  readonly sign: 1 | -1;
}

const PUSHES: readonly Push[] = SOCIAL_AXES.flatMap((axis) => [
  { axis, sign: 1 as const },
  { axis, sign: -1 as const },
]);

const DAY_NAMES = ["mon", "tue", "wed", "thu", "fri"];

const json = (path: string): unknown => JSON.parse(readFileSync(path, "utf8")) as unknown;

function load(dir: string, scenarioId: string, characterId: string): World {
  const name = dir.split("/").filter(Boolean).pop() ?? "";
  const result = loadPackage((p) => json(`${dir}/${p}`), `${name}.world`, {
    asset: (p) => (existsSync(`${dir}/${p}`) ? readFileSync(`${dir}/${p}`) : undefined),
    now: "2000-01-01T00:00:00.000Z",
    appVersion: "difficulty",
    scenarioId,
    characterId,
  });
  if (!result.world) throw new Error(JSON.stringify(result.problems));
  return result.world;
}

/** The run's social capital is the model's to move: favors are not walked through. */
type Movable = { social: Record<SocialAxis, number> };

function networkAll(run: WorkWeekRun, ids: readonly string[], got: Set<string>): void {
  for (const id of ids) if (run.network(id) !== undefined) got.add(id);
}

/** The answer that does most for the push, and for whoever is closest to their needs. */
function answer(run: WorkWeekRun, npcId: string, push: Push): number {
  const odds = run.socialAnswerOdds(npcId) ?? [];
  const stakes = run.socialAnswerStakes(npcId) ?? [];
  const scores = odds.map((o, i) => o[push.axis] * (stakes[i] ?? 0) * push.sign);
  return scores.indexOf(Math.max(...scores));
}

/** A day's unmet social goals, filled with favors: 6 to each color of whoever gives one. */
function favors(run: WorkWeekRun, world: World, day: number): void {
  const goals = world.scenario?.objectives?.find((o) => o.day === DAY_NAMES[day])?.goals ?? [];
  const social = (run as unknown as Movable).social;
  for (const goal of goals) {
    if (goal.kind !== "social" && goal.kind !== "social-low") continue;
    const sign = goal.kind === "social" ? 1 : -1;
    const target = goal.kind === "social" ? goal.min : goal.max;
    const giver = world.files.setup.npcPlacements.find(
      (c) => c.favor !== undefined && run.socialColors(c.id).includes(goal.axis),
    );
    if (!giver) continue;
    while (social[goal.axis] * sign < target * sign)
      for (const axis of run.socialColors(giver.id)) social[axis] += 6 * sign;
  }
}

/** Who one run can network with. */
function oneRun(world: World, seed: number, push: Push): Set<string> {
  const run = new WorkWeekRun(world.files, seed, new Map(), undefined, world.scenario);
  const ids = world.files.setup.npcPlacements.map((c) => c.id);
  const got = new Set<string>();
  const asked = new Set<string>();
  for (let day = 0; day < DAY_NAMES.length; day += 1) {
    run.advance(day, 600);
    networkAll(run, ids, got);
    for (const id of ids) {
      if (asked.has(id) || !run.socialQuestion(id)) continue;
      asked.add(id);
      run.testSocial(id, answer(run, id, push));
      networkAll(run, ids, got);
    }
    favors(run, world, day);
    networkAll(run, ids, got);
  }
  return got;
}

const mean = (list: readonly number[]): number =>
  list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);

/** The most runs counted before a player is taken to be stuck. */
const LIMIT = 12;

interface Result {
  readonly runs: number;
  readonly first: number;
  readonly left: readonly string[];
}

function collect(worlds: readonly World[], everyone: readonly string[], seed: number): Result {
  const have = new Set<string>();
  let first = 0;
  let runs = 0;
  while (have.size < everyone.length && runs < LIMIT) {
    let best: Set<string> = new Set();
    let gain = -1;
    worlds.forEach((world, w) => {
      PUSHES.forEach((push, p) => {
        const got = oneRun(world, seed * 1000 + runs * 100 + w * 10 + p, push);
        const fresh = [...got].filter((id) => !have.has(id)).length;
        if (fresh > gain) [best, gain] = [got, fresh];
      });
    });
    runs += 1;
    if (runs === 1) first = best.size;
    for (const id of best) have.add(id);
  }
  return { runs, first, left: everyone.filter((id) => !have.has(id)) };
}

/** Prints the table for one world. */
export function main(argv: readonly string[]): void {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: { seeds: { type: "string", default: "10" }, scenario: { type: "string" } },
  });
  const dir = positionals[0] ?? "content/story/topple-and-co";
  const seeds = Number(values.seeds);
  const file = (name: string): unknown => json(`${dir}/cfg/${name}.json`);
  const scenarios = (file("scenarios") as { scenarios: { id: string; difficulty?: string }[] })
    .scenarios;
  const characters = (file("characters") as { characters: { id: string }[] }).characters;
  console.log(`\n${dir}\n`);
  console.log("| Scenario | Difficulty | People | Best single run | Runs (mean, max) | Never |");
  console.log("| --- | --- | --- | --- | --- | --- |");
  for (const s of scenarios) {
    if (values.scenario !== undefined && s.id !== values.scenario) continue;
    const worlds = characters.map((c) => load(dir, s.id, c.id));
    const everyone = (worlds[0]?.files.setup.npcPlacements ?? []).map((c) => c.id);
    const results = Array.from({ length: seeds }, (_, i) => collect(worlds, everyone, i + 1));
    const never = new Map<string, number>();
    for (const r of results) for (const id of r.left) never.set(id, (never.get(id) ?? 0) + 1);
    const runs = results.map((r) => r.runs);
    const stuck = [...never].map(([id, n]) => `${id} ${String(n)}`).join(", ");
    console.log(
      `| ${s.id} | ${s.difficulty ?? "easy"} | ${String(everyone.length)} | ${String(Math.max(...results.map((r) => r.first)))} | ${mean(runs).toFixed(1)}, ${String(Math.max(...runs))} | ${stuck || "none"} |`,
    );
  }
}
