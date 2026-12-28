/**
 * Every story world's design lists, for each scenario, where Reputation and social capital come
 * from (SCR-2250). The section is written from the built world, so it cannot fall behind:
 * `WRITE_DOCS=1 npx vitest run test/e2e/standing-docs.test.ts` rewrites it.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { format, resolveConfig } from "prettier";
import { describe, expect, it } from "vitest";
import {
  CHAT_SPANS,
  loadPackage,
  SOCIAL_AWARD_CAP,
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  socialQuestionsFor,
  colorsOf,
  type SocialAxis,
  type World,
} from "../../src/workweek";

const BEGIN = "<!-- standing:begin (written by test/e2e/standing-docs.test.ts) -->";
const END = "<!-- standing:end -->";
/** The section goes before the first of these headings the design has. */
const BEFORE = ["## Music brief", "## How it is checked"];

const json = (path: string): unknown => JSON.parse(readFileSync(path, "utf8")) as unknown;
const plain = (n: number): string => (n < 0 ? `−${String(-n)}` : String(n));
const signed = (n: number): string => (n < 0 ? plain(n) : `+${String(n)}`);
/** "+3 to +14", or just the one value. */
const span = (all: readonly number[], show: (n: number) => string = signed): string => {
  const [low, high] = [Math.min(...all), Math.max(...all)];
  return low === high ? show(low) : `${show(low)} to ${show(high)}`;
};
const label = (a: SocialAxis): string => SOCIAL_AXIS_INFO[a].label;

interface Scenario {
  readonly id: string;
  readonly episode: string;
  readonly difficulty: string;
  readonly minReputation?: number;
  readonly start?: { readonly reputation?: number };
  readonly objectives: readonly {
    readonly goals: readonly { kind: string; min?: number; max?: number; axis?: SocialAxis }[];
  }[];
}

function load(name: string, scenarioId: string): World {
  const dir = `content/story/${name}/`;
  const result = loadPackage((n) => json(dir + n), `${name}.world`, {
    asset: (p) => (existsSync(dir + p) ? new Uint8Array(readFileSync(dir + p)) : undefined),
    now: "2000-01-01T00:00:00.000Z",
    appVersion: "test",
    scenarioId,
  });
  if (!result.world) throw new Error(JSON.stringify(result.problems));
  return result.world;
}

interface Choice {
  readonly reward: { readonly reputation: number; readonly percent: number };
  readonly penalty: { readonly reputation: number };
}

/** "+6 (40 %) or −4; +4 (65 %) or −2": what a question's three answers can do. */
const answers = (choices: readonly Choice[]): string => {
  const sure = new Set(choices.map((c) => c.reward.reputation));
  if (sure.size === 1 && choices.every((c) => c.reward.percent === 100))
    return `${signed(choices[0]!.reward.reputation)} whichever you pick`;
  return [...choices]
    .sort(
      (a, b) => b.reward.reputation - a.reward.reputation || a.reward.percent - b.reward.percent,
    )
    .map(({ reward, penalty }) =>
      reward.percent === 100
        ? signed(reward.reputation)
        : `${signed(reward.reputation)} (${String(reward.percent)} %) or ${signed(penalty.reputation)}`,
    )
    .join("; ");
};

/** What `prompts` can do: each answer set when there are one or two, else their bounds. */
function spreads(prompts: readonly { readonly choices: readonly Choice[] }[]): string {
  const count = new Map<string, number>();
  for (const p of prompts) {
    const key = answers(p.choices);
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  const all = [...count].sort((a, b) => b[1] - a[1]);
  if (all.length === 1) return all[0]![0];
  if (all.length === 2) return `${all[0]![0]}. A few: ${all[1]![0]}`;
  const choices = prompts.flatMap((p) => p.choices);
  const misses = choices.filter((c) => c.reward.percent < 100);
  return `${span(choices.map((c) => c.reward.reputation))} on a hit, ${span(
    misses.map((c) => c.penalty.reputation),
  )} on a miss, at ${span(
    misses.map((c) => c.reward.percent),
    String,
  )} %`;
}

function section(name: string, s: Scenario): string {
  const { files } = load(name, s.id);
  const people = files.setup.npcPlacements.map((c) => {
    const person = files.peopleBank.people.find((p) => p.id === c.personId)!;
    const type = files.peopleBank.personalities.find((t) => t.id === person.personalityId);
    return { c, person, first: person.name.split(" ")[0]!, colors: colorsOf(type) };
  });
  const prompt = (id: string) => files.questionBank.reputation.find((p) => p.id === id)!;

  // Work talks: one answered question for every day a person offers one.
  const offers = people.flatMap(({ c }) =>
    c.days.flatMap((d) => (d.offer?.type === "conversation" ? [d.offer] : [])),
  );
  const inMeetings = new Set(files.scheduleBank.meetings.flatMap((m) => m.promptIds ?? []));
  const pinned = new Set(offers.flatMap((o) => (o.promptId ? [o.promptId] : [])));
  // A talk asks the question it names, or else one of the person's open ones.
  const open = offers.some((o) => !o.promptId)
    ? files.questionBank.reputation.filter((p) => !inMeetings.has(p.id) && !pinned.has(p.id))
    : [];
  const talk = [...[...pinned].map(prompt), ...open];
  const meetings = files.playerSchedule.days.flatMap((d) =>
    d.meetingCandidates.flatMap(
      (m) => files.scheduleBank.meetings.find((x) => x.id === m.meetingId)?.promptIds ?? [],
    ),
  );
  const asked = people.filter(
    ({ person }) => socialQuestionsFor(files.questionBank.social, person).length > 0,
  );

  const goals = s.objectives.flatMap((d) => d.goals);
  const most = (kind: string, axis?: SocialAxis): number | undefined => {
    const all = goals.filter((g) => g.kind === kind && g.axis === axis).map((g) => g.min ?? 0);
    return all.length > 0 ? Math.max(...all) : undefined;
  };
  // The lowest a low goal asks a color to go (SCR-2340).
  const least = (axis: SocialAxis): number | undefined => {
    const all = goals.filter((g) => g.kind === "social-low" && g.axis === axis).map((g) => g.max!);
    return all.length > 0 ? Math.min(...all) : undefined;
  };
  const scored = SOCIAL_AXES.filter((a) => (most("social", a) ?? least(a)) !== undefined);
  const reputation = most("reputation");
  const needs = [
    ...(reputation === undefined ? [] : [`Reputation ${String(reputation)}`]),
    ...scored.map((a) => {
      const low = least(a);
      return low === undefined
        ? `${label(a)} ${plain(most("social", a)!)}`
        : `${label(a)} ${plain(low)} or lower`;
    }),
  ];

  const favorOf = (who: (typeof people)[number]) =>
    files.taskBank.tasks.find((t) => t.id === who.c.favor);
  const givers = people.filter((p) => favorOf(p));
  const pay = favorOf(givers[0]!)!.reward;
  const lowFavorOf = (who: (typeof people)[number]) =>
    files.taskBank.tasks.find((t) => t.id === who.c.favorLow);
  const byColor = scored.map(
    (a) =>
      `${label(a)}${least(a) === undefined ? "" : " down"} from ${
        (least(a) === undefined ? givers : people.filter((p) => lowFavorOf(p)))
          .filter((p) => p.colors.includes(a))
          .map((p) => p.first)
          .join(", ") || "no one"
      }`,
  );

  const rows = [
    ["Source", "What one gives", "In this week"],
    ["---", "---", "---"],
    ["Work talks", `Reputation ${spreads(talk)}`, `${String(offers.length)} offered`],
    ...(meetings.length > 0
      ? [
          [
            "Meeting questions",
            `Reputation ${spreads(meetings.map(prompt))}`,
            `up to ${String(meetings.length)} asked`,
          ],
        ]
      : []),
    [
      "Social questions",
      "one color, −10 to +10",
      `up to ${String(asked.length * SOCIAL_AWARD_CAP)} (${String(SOCIAL_AWARD_CAP)} each from ${String(asked.length)} people)`,
    ],
    [
      "AI chat (optional)",
      `their own colors, up to +${String(CHAT_SPANS.single.max)} (one-color type) or +${String(CHAT_SPANS.pair.max)} (two)`,
      "once a day per person",
    ],
    [
      "Favors (sure)",
      `Reputation +${String(pay.reputation)}, +${String(pay.capital)} to each of the giver's colors` +
        (scored.some((a) => least(a) !== undefined)
          ? `; a second kind takes ${String(pay.capital)} from a color a goal wants low`
          : ""),
      needs.length > 0
        ? `repeatable, from ${String(givers.length)} people`
        : "none, as no goal asks for either",
    ],
  ];

  return [
    `### ${s.episode} (${s.difficulty})`,
    "",
    `Starts at Reputation ${String(s.start?.reputation ?? files.rules.reputation.start)}, minimum ${String(s.minReputation ?? 0)}. ${needs.length > 0 ? `The highest goals ask ${needs.join(", ")}.` : "No goal asks for Reputation or a color."}`,
    "",
    ...rows.map((r) => `| ${r.join(" | ")} |`),
    ...(byColor.length > 0 ? ["", `Favors for this week's colors: ${byColor.join("; ")}.`] : []),
  ].join("\n");
}

const worlds = readdirSync("content/story", { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? [e.name] : [],
);

describe.each(worlds)("the design of %s", (name) => {
  it("lists every scenario's sources of Reputation and social capital", async () => {
    const path = `docs/world-designs/story/${name}.md`;
    const doc = readFileSync(path, "utf8");
    const { scenarios } = json(`content/story/${name}/cfg/scenarios.json`) as {
      scenarios: Scenario[];
    };
    const block = [
      BEGIN,
      "",
      "## Reputation and social capital",
      "",
      "Where each comes from, scenario by scenario. The shared rules and perks are in",
      "[story worlds](story-worlds.md#reputation-and-social-capital).",
      "",
      scenarios.map((s) => section(name, s)).join("\n\n"),
      "",
      END,
    ].join("\n");
    let next: string;
    if (doc.includes(BEGIN)) {
      next = doc.slice(0, doc.indexOf(BEGIN)) + block + doc.slice(doc.indexOf(END) + END.length);
    } else {
      const at = BEFORE.map((h) => doc.indexOf(`\n${h}`)).find((i) => i >= 0);
      next =
        at === undefined ? `${doc}\n${block}\n` : `${doc.slice(0, at)}\n${block}\n${doc.slice(at)}`;
    }
    const wanted = await format(next, { ...(await resolveConfig(path)), filepath: path });
    if (process.env.WRITE_DOCS) writeFileSync(path, wanted);
    expect(readFileSync(path, "utf8"), "rewrite with WRITE_DOCS=1").toBe(wanted);
  });
});
