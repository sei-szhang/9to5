import { CODE_RUNNER_CONFIG } from "../core";

/** Globals removed before user code runs (doc 09 §9, ADR-014). */
export const BLOCKED_GLOBALS = [
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "EventSource",
  "importScripts",
  "indexedDB",
  "caches",
  "BroadcastChannel",
  "Worker",
  "SharedWorker",
] as const;

/** Message the sandbox posts when it finishes. */
export type SandboxMessage =
  | { readonly type: "done"; readonly logs: readonly string[] }
  | {
      readonly type: "results";
      readonly logs: readonly string[];
      readonly missing: boolean;
      readonly results: readonly (
        | { readonly ok: true; readonly json?: string }
        | { readonly ok: false; readonly error: string }
      )[];
    };

/** A valid JavaScript identifier, so the function name cannot inject code. */
const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** True when `name` can be used as a function name in the sandbox. */
export function isSafeIdentifier(name: string): boolean {
  return IDENTIFIER.test(name);
}

/**
 * Prelude: captures `postMessage` and `console.log`, then removes network and storage APIs.
 * Runs before user code in the same worker script.
 */
function prelude(): string {
  return `(() => {
  const post = self.postMessage.bind(self);
  const logs = [];
  const format = (args) => args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ");
  const log = (...args) => { if (logs.length < ${CODE_RUNNER_CONFIG.maxLogLines}) logs.push(format(args)); };
  self.console = { log, info: log, warn: log, error: log, debug: log };
  for (const name of ${JSON.stringify(BLOCKED_GLOBALS)}) {
    try { Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false }); } catch {}
  }
  Object.defineProperty(self, "__sandbox", { value: Object.freeze({ post, logs }), enumerable: false });
})();
`;
}

/** Worker source that runs a snippet and reports its console output. */
export function snippetSource(code: string): string {
  return `${prelude()}${code}\n;self.__sandbox.post({ type: "done", logs: self.__sandbox.logs });\n`;
}

/**
 * Worker source that defines the user's code, then calls `functionName` with each argument
 * list. Expected values are not included: they are compared in the page (hidden tests stay hidden).
 */
export function functionSource(
  code: string,
  functionName: string,
  argsList: readonly (readonly unknown[])[],
): string {
  if (!isSafeIdentifier(functionName)) throw new Error(`Unsafe function name: ${functionName}`);
  return `${prelude()}${code}
;(() => {
  const sandbox = self.__sandbox;
  const fn = typeof ${functionName} === "function" ? ${functionName} : undefined;
  if (!fn) { sandbox.post({ type: "results", logs: sandbox.logs, missing: true, results: [] }); return; }
  const argsList = ${JSON.stringify(argsList)};
  const results = argsList.map((args) => {
    try { return { ok: true, json: JSON.stringify(fn(...args)) }; }
    catch (e) { return { ok: false, error: String(e && e.message ? e.message : e) }; }
  });
  sandbox.post({ type: "results", logs: sandbox.logs, missing: false, results });
})();
`;
}
