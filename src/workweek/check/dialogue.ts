import {
  type DialogueBank,
  type SudokuPuzzle,
  type TaskDefinition,
  type WorldFiles,
} from "../types";
import {
  drawLevels,
  isMinigameType,
  memoryFacesProblem,
  rulesOf,
  type Levels,
  type MinigameType,
} from "../minigames";
import { givensMatch, isSolved, sizeOfGameType } from "../sudoku";
import { duplicates, type Out } from "./shared";

/** Problems of social questions. */
export function checkSocialQuestions(f: WorldFiles, out: Out): void {
  const file = f.setup.files.questionBank;
  const qs = f.questionBank.social;
  if (file === undefined) return;
  duplicates(
    file,
    qs.map((q) => q.id),
    "social question",
    out,
  );
  const people = new Set(f.peopleBank.people.map((p) => p.id));
  const types = new Set(f.peopleBank.personalities.map((p) => p.id));
  for (const q of qs) {
    const report = (message: string): void => void out.push({ file, id: q.id, message });
    duplicates(
      file,
      q.answers.map((a) => a.id),
      `answer of ${q.id}, the`,
      out,
    );
    if (q.personId !== undefined && !people.has(q.personId))
      report(`Unknown person "${q.personId}".`);
    if (q.personalityId !== undefined && !types.has(q.personalityId))
      report(`Unknown personality "${q.personalityId}".`);
    const named = q.answers.filter((a) => a.result !== undefined).length;
    if (named !== 0 && named !== q.answers.length)
      report("Give all three answers a result, or none.");
  }
}

/** Problems of people and their dialogue. */
export function checkPeopleAndDialogue(f: WorldFiles, out: Out): void {
  const personalities = new Set(f.peopleBank.personalities.map((p) => p.id));
  duplicates(
    f.setup.files.peopleBank,
    f.peopleBank.people.map((p) => p.id),
    "person",
    out,
  );
  duplicates(f.setup.files.peopleBank, [...personalities], "personality", out);
  for (const p of f.peopleBank.people)
    if (!personalities.has(p.personalityId)) {
      out.push({
        file: f.setup.files.peopleBank,
        id: p.id,
        message: `Unknown personality "${p.personalityId}".`,
      });
    }
  for (const p of f.peopleBank.personalities)
    if (p.color === undefined && p.capital === undefined && p.capitals === undefined) {
      out.push({
        file: f.setup.files.peopleBank,
        id: p.id,
        message: "A personality needs a color, a capital or capitals.",
      });
    } else if (p.capital !== undefined && p.capitals !== undefined) {
      out.push({
        file: f.setup.files.peopleBank,
        id: p.id,
        message: "Give capital or capitals, not both.",
      });
    }
  checkNetwork(f, out);
  checkDialogue(f, personalities, out);
}

/** A need gives one of min and max, and a person asks each capital once (SCR-2670). */
function checkNetwork(f: WorldFiles, out: Out): void {
  for (const p of f.peopleBank.people) {
    const needs = p.network?.needs ?? [];
    const one = needs.every((n) => (n.min === undefined) !== (n.max === undefined));
    if (one && new Set(needs.map((n) => n.axis)).size === needs.length) continue;
    out.push({
      file: f.setup.files.peopleBank,
      id: p.id,
      message: "Each network need gives min or max, and each capital is asked once.",
    });
  }
}

/** Every task a line waits for is in the task bank (SCR-2510). */
function checkAfter(f: WorldFiles, p: DialogueBank["linePools"][number], out: Out): void {
  const tasks = new Set(f.taskBank.tasks.map((t) => t.id));
  for (const l of p.lines)
    for (const id of l.after ?? [])
      if (!tasks.has(id))
        out.push({
          file: f.setup.files.dialogueBank,
          id: `${p.id}/${l.id}`,
          message: `Unknown task "${id}" in "after".`,
        });
}

function checkDialogue(f: WorldFiles, personalities: ReadonlySet<string>, out: Out): void {
  const file = f.setup.files.dialogueBank;
  const pools = f.dialogueBank.linePools;
  duplicates(
    file,
    pools.map((p) => p.id),
    "line pool",
    out,
  );
  const questions = f.setup.files.questionBank ?? "";
  duplicates(
    questions,
    f.questionBank.reputation.map((p) => p.id),
    "prompt",
    out,
  );
  const people = new Set(f.peopleBank.people.map((p) => p.id));
  const checkOwner = (
    file: string,
    p: { id: string; personalityId?: string; personId?: string },
  ): void => {
    if ((p.personalityId === undefined) === (p.personId === undefined))
      out.push({ file, id: p.id, message: "Give exactly one of personalityId and personId." });
    else if (p.personalityId !== undefined && !personalities.has(p.personalityId))
      out.push({ file, id: p.id, message: "Unknown personality." });
    else if (p.personId !== undefined && !people.has(p.personId))
      out.push({ file, id: p.id, message: `Unknown person "${p.personId}".` });
  };
  for (const p of pools) {
    checkOwner(file, p);
    duplicates(
      file,
      p.lines.map((l) => `${p.id}/${l.id}`),
      "line",
      out,
    );
    if (p.lines.every((l) => (l.days ?? l.after) !== undefined))
      out.push({ file, id: p.id, message: 'Keep one line without "days" or "after".' });
    checkAfter(f, p, out);
  }
  const followUps = new Set(pools.filter((p) => p.use === "follow-up").map((p) => p.id));
  const readable = new Set(f.pictures?.pictures.filter((p) => p.popup).map((p) => p.id));
  for (const p of f.questionBank.reputation) {
    checkOwner(questions, p);
    if (!followUps.has(p.followUpPoolId)) {
      out.push({
        file: questions,
        id: p.id,
        message: `Unknown follow-up pool "${p.followUpPoolId}".`,
      });
    }
    const answers = [...p.choices, ...(p.insight ? [p.insight] : [])];
    duplicates(
      questions,
      answers.map((c) => `${p.id}/${c.id}`),
      "choice",
      out,
    );
    if (p.insight && !readable.has(p.insight.pictureId))
      out.push({
        file: questions,
        id: p.id,
        message: `The insight's picture "${p.insight.pictureId}" is not a picture with a popup.`,
      });
    for (const c of answers) {
      if (c.reward.percent + c.penalty.percent !== 100) {
        out.push({
          file: questions,
          id: `${p.id}/${c.id}`,
          message: "The reward and penalty chances must add up to 100%.",
        });
      }
    }
  }
}

/** Problems of trivia banks. */
export function checkTrivia(f: WorldFiles, out: Out): void {
  const file = f.setup.files.triviaBank;
  const cats = new Map(
    f.triviaBank.categories.map((c) => [c.id, new Set((c.subcategories ?? []).map((s) => s.id))]),
  );
  duplicates(
    file,
    f.triviaBank.questions.map((q) => q.id),
    "question",
    out,
  );
  for (const q of f.triviaBank.questions) {
    const subs = cats.get(q.categoryId);
    if (!subs) out.push({ file, id: q.id, message: `Unknown category "${q.categoryId}".` });
    else if (q.subcategoryId !== undefined && !subs.has(q.subcategoryId)) {
      out.push({ file, id: q.id, message: `Unknown subcategory "${q.subcategoryId}".` });
    }
    duplicates(
      file,
      q.choices.map((c) => `${q.id}/${c.id}`),
      "choice",
      out,
    );
    if (!q.choices.some((c) => c.id === q.correctChoiceId)) {
      out.push({ file, id: q.id, message: `The answer "${q.correctChoiceId}" is not a choice.` });
    }
  }
}

/** What is wrong with one minigame level, by itself and against the people bank. */
function levelProblems(game: MinigameType, level: Levels[MinigameType], f: WorldFiles): string[] {
  const faces =
    game === "meeting-memory"
      ? memoryFacesProblem(level as Levels["meeting-memory"], f.peopleBank.people)
      : undefined;
  return [rulesOf(game).check(level), faces].filter((m) => m !== undefined);
}

/** Problems of puzzles. */
export function checkPuzzles(f: WorldFiles, out: Out): void {
  for (const bank of f.puzzleBanks) {
    const file = f.setup.puzzleBanks.find((p) => p.gameType === bank.gameType)?.file ?? bank.id;
    duplicates(
      file,
      bank.puzzles.map((p) => p.id),
      "puzzle",
      out,
    );
    const size = sizeOfGameType(bank.gameType);
    for (const level of bank.puzzles) {
      if (isMinigameType(bank.gameType)) {
        for (const message of levelProblems(bank.gameType, level as Levels[MinigameType], f))
          out.push({ file, id: level.id, message });
        continue;
      }
      const p = level as SudokuPuzzle;
      if (size !== undefined && p.solution.length !== size)
        out.push({
          file,
          id: p.id,
          message: `The grid must be ${String(size)} by ${String(size)}.`,
        });
      else if (!isSolved(p.solution))
        out.push({ file, id: p.id, message: "The solution is not a valid grid." });
      else if (!givensMatch(p.givens, p.solution)) {
        out.push({ file, id: p.id, message: "The givens disagree with the solution." });
      }
    }
  }
}

/** Questions a trivia draw can pick from. */
export function triviaPool(f: WorldFiles, t: TaskDefinition): readonly string[] {
  const a = t.activity;
  if (a.type !== "trivia") return [];
  const s = a.selection;
  if (s.mode === "fixed") return s.questionIds;
  return f.triviaBank.questions
    .filter(
      (q) =>
        q.categoryId === s.categoryId &&
        (s.subcategoryId === undefined || q.subcategoryId === s.subcategoryId) &&
        (s.difficulty === undefined || q.difficulty === s.difficulty),
    )
    .map((q) => q.id);
}

/** Puzzles a minigame task can pick from: its own, or the shared set (SCR-760). */
export function puzzlePool(f: WorldFiles, t: TaskDefinition): readonly string[] {
  const a = t.activity;
  if (a.type !== "minigame") return [];
  const s = a.selection;
  if (s.mode === "fixed") return s.puzzleIds;
  return drawLevels(f, a.gameType, s.difficulty).map((p) => p.id);
}
