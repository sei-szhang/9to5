import {
  type CodeRunFailure,
  type CodeRunResult,
  type CodeRunnerPort,
  type SnippetResult,
  type TestCase,
  type TestOutcome,
} from "../core";
import { functionSource, snippetSource, type SandboxMessage } from "./code-sandbox";

/** Outcome of one sandbox worker run. */
type WorkerOutcome =
  | { readonly kind: "message"; readonly message: SandboxMessage; readonly ms: number }
  | {
      readonly kind: "failure";
      readonly failure: CodeRunFailure;
      readonly message: string;
      readonly ms: number;
    };

/**
 * Runs challenge code in a fresh blob-URL worker per run (ADR-014). The worker is terminated
 * when it answers or when the time limit passes, which stops infinite loops (spike SP-5).
 */
export class WorkerCodeRunner implements CodeRunnerPort {
  /** Runs a snippet and returns its console output. */
  async runSnippet(request: { code: string; timeLimitMs: number }): Promise<SnippetResult> {
    const outcome = await runWorker(snippetSource(request.code), request.timeLimitMs);
    if (outcome.kind === "failure") {
      return {
        ok: false,
        failure: outcome.failure,
        message: outcome.message,
        output: "",
        durationMs: outcome.ms,
      };
    }
    return { ok: true, output: outcome.message.logs.join("\n"), durationMs: outcome.ms };
  }

  /** Calls `functionName` with each test's arguments and compares results in the page. */
  async runFunction(request: {
    code: string;
    functionName: string;
    tests: readonly TestCase[];
    timeLimitMs: number;
  }): Promise<CodeRunResult> {
    let source: string;
    try {
      source = functionSource(
        request.code,
        request.functionName,
        request.tests.map((t) => t.args),
      );
    } catch (error) {
      return { ok: false, failure: "sandbox", message: String(error), durationMs: 0 };
    }
    const outcome = await runWorker(source, request.timeLimitMs);
    if (outcome.kind === "failure") {
      return {
        ok: false,
        failure: outcome.failure,
        message: outcome.message,
        durationMs: outcome.ms,
      };
    }
    const message = outcome.message;
    if (message.type !== "results") {
      return {
        ok: false,
        failure: "sandbox",
        message: "Unexpected sandbox reply",
        durationMs: outcome.ms,
      };
    }
    if (message.missing) {
      return {
        ok: false,
        failure: "missing-function",
        message: `${request.functionName} is not defined`,
        durationMs: outcome.ms,
      };
    }
    const outcomes = request.tests.map((test, index): TestOutcome => {
      const r = message.results[index];
      if (!r) return { index, passed: false, error: "No result" };
      if (!r.ok) return { index, passed: false, error: r.error };
      return {
        index,
        passed: r.json === JSON.stringify(test.expected),
        ...(r.json === undefined ? {} : { actualJson: r.json }),
      };
    });
    return {
      ok: true,
      outcomes,
      passed: outcomes.filter((o) => o.passed).length,
      total: outcomes.length,
      logs: message.logs,
      durationMs: outcome.ms,
    };
  }
}

/** Starts a worker from `source`, waits for its first message, an error or the time limit. */
function runWorker(source: string, timeLimitMs: number): Promise<WorkerOutcome> {
  const started = performance.now();
  const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const worker = new Worker(url);
  return new Promise<WorkerOutcome>((resolve) => {
    const finish = (outcome: WorkerOutcome): void => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(outcome);
    };
    const ms = (): number => performance.now() - started;
    const timer = setTimeout(() => {
      finish({
        kind: "failure",
        failure: "timeout",
        message: `Stopped after ${timeLimitMs} ms (time limit).`,
        ms: ms(),
      });
    }, timeLimitMs);
    worker.onmessage = (event: MessageEvent<SandboxMessage>) => {
      finish({ kind: "message", message: event.data, ms: ms() });
    };
    worker.onerror = (event: ErrorEvent) => {
      event.preventDefault();
      const text = event.message || "Script error";
      finish({
        kind: "failure",
        failure: text.includes("SyntaxError") ? "syntax" : "runtime",
        message: text,
        ms: ms(),
      });
    };
  });
}
