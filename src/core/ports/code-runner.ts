/** One function test: call with `args`, compare with `expected` by deep JSON equality (doc 13 §9). */
export interface TestCase {
  readonly args: readonly unknown[];
  readonly expected: unknown;
}

/** Outcome of one test case. */
export interface TestOutcome {
  readonly index: number;
  readonly passed: boolean;
  /** JSON text of the returned value, or undefined when the call threw. */
  readonly actualJson?: string;
  readonly error?: string;
}

/** Why a run could not complete. */
export type CodeRunFailure = "timeout" | "syntax" | "missing-function" | "runtime" | "sandbox";

/** Result of running a function against tests. */
export type CodeRunResult =
  | {
      readonly ok: true;
      readonly outcomes: readonly TestOutcome[];
      readonly passed: number;
      readonly total: number;
      readonly logs: readonly string[];
      readonly durationMs: number;
    }
  | {
      readonly ok: false;
      readonly failure: CodeRunFailure;
      readonly message: string;
      readonly durationMs: number;
    };

/** Result of running a snippet and capturing its console output. */
export type SnippetResult =
  | { readonly ok: true; readonly output: string; readonly durationMs: number }
  | {
      readonly ok: false;
      readonly failure: CodeRunFailure;
      readonly message: string;
      readonly output: string;
      readonly durationMs: number;
    };

/**
 * Runs untrusted challenge code in isolation with a hard time limit (doc 02 §4, ADR-014).
 * Used by the content validator in Phase 1 and by challenges in Phase 2.
 */
export interface CodeRunnerPort {
  runFunction(request: {
    readonly code: string;
    readonly functionName: string;
    readonly tests: readonly TestCase[];
    readonly timeLimitMs: number;
  }): Promise<CodeRunResult>;
  runSnippet(request: {
    readonly code: string;
    readonly timeLimitMs: number;
  }): Promise<SnippetResult>;
}

/** Formats one `console.log` call: strings as-is, other values as JSON, joined by spaces (doc 13 §9). */
export function formatLogArgs(args: readonly unknown[]): string {
  return args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ");
}

/** Deep JSON equality used for test comparison (doc 13 §9). */
export function jsonEqual(actual: unknown, expected: unknown): boolean {
  return JSON.stringify(actual) === JSON.stringify(expected);
}
