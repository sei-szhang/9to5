import { CODE_RUNNER_CONFIG, CONTENT_VALIDATION, type CodeRunnerPort, type TestCase } from "../../core";
import type { Challenge } from "../schema";
import type { ValidationContext } from "./context";

/** Rule 4: challenges are complete, and their solutions and snippets actually run as claimed. */
export async function checkChallenges(ctx: ValidationContext, runner: CodeRunnerPort | undefined): Promise<void> {
  for (const c of ctx.pack.challenges) {
    const w = `challenge ${c.id}`;
    ctx.sources(c.sourceRefs, w);
    if (c.format === "write") await checkWrite(ctx, c, w, runner);
    else if (c.format === "predict") await checkPredict(ctx, c, w, runner);
    else checkBug(ctx, c, w);
  }
}

async function checkWrite(
  ctx: ValidationContext,
  c: Challenge,
  w: string,
  runner: CodeRunnerPort | undefined,
): Promise<void> {
  if (c.functionName === undefined || c.solution === undefined) ctx.error(w, "write needs functionName and solution");
  if ((c.tests?.length ?? 0) < CONTENT_VALIDATION.minVisibleTests) ctx.error(w, "write needs ≥ 2 visible tests");
  if ((c.hiddenTests?.length ?? 0) < 1) ctx.warn(w, "write should have hidden tests");
  if (runner && c.solution !== undefined && c.functionName !== undefined) {
    await runSolution(ctx, w, runner, c.solution, c.functionName, [...(c.tests ?? []), ...(c.hiddenTests ?? [])]);
  }
}

/** Runs the reference solution against every visible and hidden test. */
async function runSolution(
  ctx: ValidationContext,
  w: string,
  runner: CodeRunnerPort,
  code: string,
  functionName: string,
  tests: readonly TestCase[],
): Promise<void> {
  const result = await runner.runFunction({ code, functionName, tests, timeLimitMs: CODE_RUNNER_CONFIG.timeLimitMs });
  if (!result.ok) {
    ctx.error(w, `solution error: ${result.message}`);
    return;
  }
  for (const outcome of result.outcomes.filter((o) => !o.passed)) {
    const expected = JSON.stringify(tests[outcome.index]?.expected);
    const got = outcome.error ?? outcome.actualJson ?? "undefined";
    ctx.error(w, `solution fails test ${outcome.index}: got ${got}, expected ${expected}`);
  }
}

async function checkPredict(ctx: ValidationContext, c: Challenge, w: string, runner: CodeRunnerPort | undefined): Promise<void> {
  if (c.snippet === undefined || c.expectedOutput === undefined) ctx.error(w, "predict needs snippet and expectedOutput");
  if (c.choices && c.expectedOutput !== undefined && !c.choices.includes(c.expectedOutput)) {
    ctx.error(w, "choices must contain expectedOutput");
  }
  if (!runner || c.snippet === undefined) return;
  const result = await runner.runSnippet({ code: c.snippet, timeLimitMs: CODE_RUNNER_CONFIG.timeLimitMs });
  if (!result.ok) ctx.error(w, `snippet error: ${result.message}`);
  else if (result.output !== c.expectedOutput) {
    ctx.error(w, `snippet prints ${JSON.stringify(result.output)}, expected ${JSON.stringify(c.expectedOutput)}`);
  }
}

function checkBug(ctx: ValidationContext, c: Challenge, w: string): void {
  const lines = (c.snippet ?? "").split("\n").length;
  if (c.snippet === undefined || c.bugLine === undefined || c.bugLine < 1 || c.bugLine > lines) {
    ctx.error(w, "bug needs snippet and valid bugLine");
  }
  if ((c.fixChoices ?? []).filter((f) => f.correct).length !== 1) ctx.error(w, "bug needs exactly one correct fix");
}
