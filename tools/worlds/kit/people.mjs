/** What people say: greetings, small talk, work talks and social questions. */
import { withNetwork } from "../network.mjs";
import { DAYS, onlyIn, shuffle } from "./common.mjs";

/**
 * One line of a greeting or small talk pool. A string is said any time; `{ mon: text }` on that
 * day; `{ "task-id": text }` once that task is finished (several ids with commas).
 */
function lineOf(line, i) {
  const id = `line-${String(i + 1)}`;
  if (typeof line === "string") return { id, text: line };
  if (line.text !== undefined) return { id, ...line };
  const [[key, text]] = Object.entries(line);
  const keys = key.split(",");
  return DAYS.includes(key) || keys.every((k) => DAYS.includes(k))
    ? { id, text, days: keys }
    : { id, text, after: keys };
}

/**
 * The greeting and small talk pools of one person. A scenario with its own lines in
 * `world.lines` (tools/worlds/<name>/lines.mjs) gets a pool of its own; the others share the
 * person's.
 */
function voicePools(world, sids, p, use, own, shared) {
  const pool = (lines, scenarios) => ({
    id: `${p.id}-${use}`,
    personId: p.id,
    use,
    lines: lines.map(lineOf),
    ...onlyIn(scenarios.length < sids.length && scenarios),
  });
  // Small talk is found by its pool id (`ambientPoolId`), so that one stays the same.
  const id = (sid) => (use === "ambient" ? `${p.id}-ambient` : `${p.id}-${sid}-greeting`);
  const written = sids.filter((sid) => world.lines?.[sid]?.[p.id]?.[own]);
  const rest = sids.filter((sid) => !written.includes(sid));
  return [
    ...written.map((sid) => ({ ...pool(world.lines[sid][p.id][own], [sid]), id: id(sid) })),
    ...(rest.length > 0 ? [pool(shared, rest)] : []),
  ];
}

/**
 * The questions of one kind (`talk` or `ask`) a person asks: theirs from people.mjs, with the
 * ones a scenario tells its own way in their place. `world.lines` holds them as `[number, ...]`,
 * counted from 1, under the scenario's id, or under "all" to replace one for every scenario.
 */
function questionsOf(world, sids, p, kind, shared) {
  const find = (key, n) => world.lines?.[key]?.[p.id]?.[kind]?.find(([k]) => k === n)?.slice(1);
  return shared.flatMap((base, i) => {
    const own = sids.filter((sid) => find(sid, i + 1));
    const rest = sids.filter((sid) => !own.includes(sid));
    const scoped = (entry, scenarios) => ({
      i,
      entry,
      ...onlyIn(scenarios.length < sids.length && scenarios),
    });
    return [
      ...own.map((sid) => scoped(find(sid, i + 1), [sid])),
      ...(rest.length > 0 ? [scoped(find("all", i + 1) ?? base, rest)] : []),
    ];
  });
}

/** A line can only wait for a task of the scenario that says it. */
function checkAfter(scenarios, pools) {
  const tasksOf = new Map(
    scenarios.map((s) => [
      s.id,
      new Set(s.days.flatMap((d) => [...d.main, ...d.optional].map((t) => t.id))),
    ]),
  );
  for (const pool of pools)
    for (const sid of pool.scenarios ?? tasksOf.keys())
      for (const id of pool.lines.flatMap((l) => l.after ?? []))
        if (!tasksOf.get(sid).has(id)) throw new Error(`${pool.id}: ${sid} has no task ${id}`);
  return pools;
}

/** Writes the people and their lines. */
export function writePeople({ name: folder, world, write, head, sids }) {
  const { people } = world;
  write("lib/people-bank.json", {
    ...head("people-bank", "People"),
    personalities: world.personalities,
    people: withNetwork(folder, people).map(
      ({ id, name, title, type, person, manner, network }) => ({
        id,
        name,
        title,
        personalityId: type,
        person,
        manner,
        network,
      }),
    ),
  });
  const pools = people.flatMap((p) => [
    ...voicePools(world, sids, p, "greeting", "hi", p.greetings),
    ...voicePools(world, sids, p, "ambient", "chat", p.ambient),
    { id: `${p.id}-follow-up`, personId: p.id, use: "follow-up", lines: p.followUps.map(lineOf) },
  ]);
  write("lib/dialogue-bank.json", {
    ...head("dialogue-bank", "Dialogue"),
    linePools: checkAfter(world.scenarios, pools),
  });
}

/**
 * Bold, middle and careful: `[Reputation gained, chance in %, Reputation lost]`. A world sets how
 * bold its talk can be with `odds`.
 */
const ODDS = [
  [6, 40, -4],
  [4, 65, -2],
  [3, 90, -1],
];

/** The answers of a work talk, from the boldest to the most careful. */
export const riskyChoices = (world, answers) =>
  answers.map((text, k) => {
    const [gain, percent, loss] = (world.odds ?? ODDS)[k];
    return {
      id: ["bold", "middle", "careful"][k],
      text: `“${text}”`,
      reward: { reputation: gain, percent },
      penalty: { reputation: loss, percent: 100 - percent },
    };
  });

/** One question a person asks about work. */
function workTalk(world, p, { entry: [question, ...answers], i, scenarios }) {
  const id = `${p.id}-talk-${String(i + 1)}`;
  return {
    id,
    personId: p.id,
    question,
    choices: shuffle(riskyChoices(world, answers), id),
    followUpPoolId: `${p.id}-follow-up`,
    ...onlyIn(scenarios),
  };
}

/** One social question, its answers written from the best to the worst. */
function socialQuestion(p, { entry: [question, ...answers], i, scenarios }) {
  const id = `${p.id}-social-${String(i + 1)}`;
  const marked = answers.map(([text, reply], k) => ({
    text,
    reply,
    result: ["good", "okay", "poor"][k],
  }));
  return {
    id,
    personId: p.id,
    question: `“${question}”`,
    answers: shuffle(marked, id).map((a, k) => ({ id: "abc"[k], ...a })),
    ...onlyIn(scenarios),
  };
}

/** Writes the questions of work talks, of meetings (`prompts`) and of social interactions. */
export function writeQuestions({ world, write, head, sids }, prompts) {
  const all = (kind, field, make) =>
    world.people.flatMap((p) => questionsOf(world, sids, p, kind, p[field]).map((q) => make(p, q)));
  write("lib/question-bank.json", {
    ...head("question-bank", "Questions"),
    reputation: [...all("talk", "talks", (p, q) => workTalk(world, p, q)), ...prompts],
    social: all("ask", "social", socialQuestion),
  });
}
