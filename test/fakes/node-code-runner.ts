import vm from "node:vm";
import {
  formatLogArgs,
  jsonEqual,
  type CodeRunFailure,
  type CodeRunResult,
  type CodeRunnerPort,
  type SnippetResult,
  type TestCase,
  type TestOutcome,
} from "../../src/core";

/** Classifies an error thrown by node:vm. */
function failureOf(error: unknown): CodeRunFailure {
  const code = (error as { code?: string } | null)?.code;
  if (code === "ERR_SCRIPT_EXECUTION_TIMEOUT") return "timeout";
  if (error instanceof Error && error.name === "SyntaxError") return "syntax";
  return "runtime";
}

const message = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/**
 * {@link CodeRunnerPort} for Node tests, using `node:vm` like the reference validator.
 * Not a security boundary; the browser uses the sandboxed worker runner.
 */
export class NodeCodeRunner implements CodeRunnerPort {
  runSnippet(request: { code: string; timeLimitMs: number }): Promise<SnippetResult> {
    const started = performance.now();
    const logs: string[] = [];
    const context = vm.createContext({
      console: { log: (...a: unknown[]) => logs.push(formatLogArgs(a)) },
    });
    try {
      vm.runInContext(request.code, context, { timeout: request.timeLimitMs });
      return Promise.resolve({
        ok: true,
        output: logs.join("\n"),
        durationMs: performance.now() - started,
      });
    } catch (error) {
      return Promise.resolve({
        ok: false,
        failure: failureOf(error),
        message: message(error),
        output: logs.join("\n"),
        durationMs: performance.now() - started,
      });
    }
  }

  runFunction(request: {
    code: string;
    functionName: string;
    tests: readonly TestCase[];
    timeLimitMs: number;
  }): Promise<CodeRunResult> {
    const started = performance.now();
    const logs: string[] = [];
    const context = vm.createContext({
      console: { log: (...a: unknown[]) => logs.push(formatLogArgs(a)) },
    });
    const fail = (failure: CodeRunFailure, text: string): Promise<CodeRunResult> =>
      Promise.resolve({
        ok: false,
        failure,
        message: text,
        durationMs: performance.now() - started,
      });
    try {
      vm.runInContext(`${request.code}\n;globalThis.__fn = ${request.functionName};`, context, {
        timeout: request.timeLimitMs,
      });
    } catch (error) {
      const kind =
        error instanceof Error && error.name === "ReferenceError"
          ? "missing-function"
          : failureOf(error);
      return fail(kind, message(error));
    }
    if (typeof (context as { __fn?: unknown }).__fn !== "function") {
      return fail("missing-function", `${request.functionName} is not a function`);
    }
    const outcomes: TestOutcome[] = [];
    for (const [index, test] of request.tests.entries()) {
      (context as { __args?: unknown }).__args = structuredClone(test.args);
      try {
        const actual: unknown = vm.runInContext("__fn(...__args)", context, {
          timeout: request.timeLimitMs,
        });
        outcomes.push({
          index,
          passed: jsonEqual(actual, test.expected),
          actualJson: JSON.stringify(actual),
        });
      } catch (error) {
        if (failureOf(error) === "timeout") return fail("timeout", message(error));
        outcomes.push({ index, passed: false, error: message(error) });
      }
    }
    const passed = outcomes.filter((o) => o.passed).length;
    return Promise.resolve({
      ok: true,
      outcomes,
      passed,
      total: outcomes.length,
      logs,
      durationMs: performance.now() - started,
    });
  }
}
