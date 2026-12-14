import { describe, expect, it } from "vitest";
import { NodeCodeRunner } from "../../../test/fakes";
import { runReference, samplePack } from "../../../test/helpers/packs";
import type { ContentPack } from "../schema";
import { formatIssue, validatePack } from "./index";

const runner = new NodeCodeRunner();
const validate = (pack: unknown) => validatePack(pack, { codeRunner: runner });
const errorsOf = async (pack: unknown) => (await validate(pack)).errors.map(formatIssue);

/** A sample-pack mutation that the doc 13 rules must reject. */
type Mutation = (p: ContentPack) => void;

const first = <T,>(items: readonly T[], test: (x: T) => boolean): T => {
  const found = items.find(test);
  if (!found) throw new Error("fixture item not found");
  return found;
};

/** Mutations both validators detect; each reference error must appear in ours (FR-CNT-01 equivalence). */
const SHARED: Record<string, Mutation> = {
  "rule 2 duplicate id": (p) => {
    p.items[1]!.id = p.items[0]!.id;
  },
  "rule 2 missing prefix": (p) => {
    p.skills[0]!.id = "brisk";
  },
  "rule 2 unresolved reference": (p) => {
    p.npcs[0]!.dialogue.default = "dlg-nowhere";
  },
  "rule 3 missing next and unreachable node": (p) => {
    const d = p.dialogues[0]!;
    d.nodes.orphan = { type: "end" };
    const start = d.nodes[d.start]!;
    if (start.type === "line") start.next = "missing-node";
  },
  "rule 3 choice with one option": (p) => {
    const node = first(p.dialogues.flatMap((d) => Object.values(d.nodes)), (n) => n.type === "choice");
    if (node.type === "choice") node.options = node.options.slice(0, 1);
  },
  "rule 3 open bands": (p) => {
    const node = first(p.dialogues.flatMap((d) => Object.values(d.nodes)), (n) => n.type === "open");
    if (node.type === "open") node.bands = [...node.bands].reverse();
  },
  "rule 4 wrong solution": (p) => {
    const c = first(p.challenges, (x) => x.format === "write");
    c.tests![0]!.expected = "definitely not this";
  },
  "rule 4 wrong predicted output": (p) => {
    const c = first(p.challenges, (x) => x.format === "predict");
    c.expectedOutput = "nope";
    c.choices = undefined;
  },
  "rule 4 bug with two correct fixes": (p) => {
    const c = first(p.challenges, (x) => x.format === "bug");
    c.fixChoices = c.fixChoices!.map((f) => ({ ...f, correct: true }));
  },
  "rule 5 training quiz size and deadline": (p) => {
    const t = p.trainings[0]!;
    t.quiz = t.quiz.slice(0, 2);
    t.deadline = { day: 6, time: "18:00" };
  },
  "rule 6 next cycle": (p) => {
    const q = first(p.quests, (x) => typeof x.next === "string");
    const target = first(p.quests, (x) => x.id === q.next);
    target.next = q.id;
  },
  "rule 6 bad deadline": (p) => {
    first(p.quests, (q) => q.deadline !== undefined).deadline = { day: 9, time: "08:00" };
  },
  "rule 7 asymmetric excludes": (p) => {
    const s = first(p.skills, (x) => (x.excludes ?? []).length > 0);
    const other = first(p.skills, (x) => x.id === s.excludes![0]);
    other.excludes = [];
  },
  "rule 8 rubric weights": (p) => {
    p.rubrics[0]!.criteria[0]!.weight += 0.5;
  },
  "rule 9 grades": (p) => {
    p.grades = [...p.grades].reverse();
  },
  "rule 10 missing sources": (p) => {
    p.challenges[0]!.sourceRefs = [];
    p.talkingPoints[0]!.sourceRefs = ["src-unknown"];
  },
};

describe("validatePack on the sample pack (FR-CNT-01, FR-CNT-02)", () => {
  it("accepts the sample pack with 0 errors and 0 warnings, running all code", async () => {
    const result = await validate(samplePack());
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.codeChecked).toBe(true);
  });

  it("produces the same balance report as the reference validator", async () => {
    const ours = await validate(samplePack());
    expect(ours.report).toEqual(runReference(samplePack()).report);
  });

  it("skips code checks without a runner", async () => {
    const pack = samplePack();
    first(pack.challenges, (x) => x.format === "write").tests![0]!.expected = "wrong";
    const result = await validatePack(pack);
    expect(result.errors).toEqual([]);
    expect(result.codeChecked).toBe(false);
  });
});

describe("validatePack matches the reference on invalid packs", () => {
  for (const [name, mutate] of Object.entries(SHARED)) {
    it(`detects ${name}`, async () => {
      const pack = samplePack();
      mutate(pack);
      const reference = runReference(pack);
      const ours = await errorsOf(pack);
      expect(reference.errors.length).toBeGreaterThan(0);
      expect(ours.length).toBeGreaterThan(0);
      for (const message of reference.errors) expect(ours).toContain(message);
    });
  }
});

describe("validatePack rules beyond the reference (doc 13 §13)", () => {
  it("rule 1 rejects unknown nested fields and wrong types", async () => {
    const pack = samplePack() as unknown as { quests: Record<string, unknown>[]; npcs: Record<string, unknown>[] };
    pack.quests[0]!.priority = "high";
    pack.npcs[0]!.title = 7;
    const result = await validate(pack);
    expect(result.pack).toBeUndefined();
    expect(result.errors.map((e) => e.where)).toEqual(expect.arrayContaining(["quests.0", "npcs.0.title"]));
  });

  it("rule 6 rejects a quest that closes its own ancestor", async () => {
    const pack = samplePack();
    const parent = first(pack.quests, (x) => typeof x.next === "string");
    const child = first(pack.quests, (x) => x.id === parent.next);
    child.closes = [parent.id];
    expect(await errorsOf(pack)).toContain(`quest ${child.id}: closes its ancestor '${parent.id}'`);
  });

  it("rule 7 rejects requires cycles", async () => {
    const pack = samplePack();
    pack.skills[0]!.requires = [pack.skills[1]!.id];
    pack.skills[1]!.requires = [pack.skills[0]!.id];
    expect((await errorsOf(pack)).some((e) => e.includes("cycle in requires"))).toBe(true);
  });

  it("reports syntax errors and missing functions in solutions", async () => {
    const pack = samplePack();
    const c = first(pack.challenges, (x) => x.format === "write");
    c.solution = "function (";
    expect((await errorsOf(pack)).some((e) => e.startsWith(`challenge ${c.id}: solution error`))).toBe(true);
    c.solution = "const unrelated = 1;";
    expect((await errorsOf(pack)).some((e) => e.startsWith(`challenge ${c.id}: solution error`))).toBe(true);
  });

  it("warns about uncovered agenda topics, ungranted talking points and missing calibration", async () => {
    const pack = samplePack();
    pack.presentations.final.agendaTopics.push("underwater-basket-weaving");
    pack.rubrics[0]!.calibration = undefined;
    pack.talkingPoints.push({ ...pack.talkingPoints[0]!, id: "tp-nobody-grants-this" });
    const warnings = (await validate(pack)).warnings.map(formatIssue);
    expect(warnings).toContain("talkingPoint tp-nobody-grants-this: not granted by any effect");
    expect(warnings).toContain("presentations.final: agenda topic 'underwater-basket-weaving' not covered by any talking point");
    expect(warnings).toContain(`rubric ${pack.rubrics[0]!.id}: no calibration examples`);
  });

  it("warns about long text and zero-weight random emails", async () => {
    const pack = samplePack();
    const random = first(pack.emails, (m) => m.trigger.type === "random");
    random.trigger = { type: "random", weight: 0 };
    random.subject = "x".repeat(81);
    const warnings = (await validate(pack)).warnings.map(formatIssue);
    expect(warnings).toContain(`email ${random.id}: random email weight must be > 0`);
    expect(warnings).toContain(`email ${random.id}: subject > 80 chars`);
  });
});
