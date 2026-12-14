import vm from "node:vm";
import { describe, expect, it } from "vitest";
import {
  BLOCKED_GLOBALS,
  functionSource,
  isSafeIdentifier,
  snippetSource,
  type SandboxMessage,
} from "./code-sandbox";

/** Runs sandbox source in a fake worker global and returns what it posted. */
function runInFakeWorker(source: string): SandboxMessage[] {
  const posted: SandboxMessage[] = [];
  const global: Record<string, unknown> = {
    postMessage: (m: SandboxMessage) => posted.push(m),
    fetch: () => "network!",
    importScripts: () => undefined,
    indexedDB: {},
    XMLHttpRequest: () => "xhr",
    WebSocket: () => "socket",
  };
  global.self = global;
  vm.runInContext(source, vm.createContext(global), { timeout: 1000 });
  return posted;
}

describe("code sandbox source (ADR-014, SP-5)", () => {
  it("captures console output with the doc 13 formatting rule", () => {
    const [m] = runInFakeWorker(
      snippetSource('console.log("a", 1, [2], {b: 3}); console.log(String(null));'),
    );
    expect(m).toEqual({ type: "done", logs: ['a 1 [2] {"b":3}', "null"] });
  });

  it("removes network and storage APIs before user code runs", () => {
    const probe = BLOCKED_GLOBALS.map((n) => `console.log("${n}", typeof ${n});`).join("\n");
    const [m] = runInFakeWorker(snippetSource(probe));
    expect(m?.type === "done" && m.logs.every((line) => line.endsWith(" undefined"))).toBe(true);
    const [again] = runInFakeWorker(snippetSource("fetch = () => 1; console.log(typeof fetch);"));
    expect(again).toEqual({ type: "done", logs: ["undefined"] });
  });

  it("calls the function for each argument list without sending expected values", () => {
    const source = functionSource("function add(a, b) { return a + b; }", "add", [
      [1, 2],
      [[1], 2],
    ]);
    expect(source).not.toContain("expected");
    const [m] = runInFakeWorker(source);
    expect(m).toEqual({
      type: "results",
      logs: [],
      missing: false,
      results: [
        { ok: true, json: "3" },
        { ok: true, json: '"12"' },
      ],
    });
  });

  it("supports const arrow functions, reports thrown errors and undefined results", () => {
    const code =
      'const f = (x) => { if (x < 0) throw new Error("negative"); return x > 0 ? x : undefined; };';
    const [m] = runInFakeWorker(functionSource(code, "f", [[-1], [0], [5]]));
    expect(m?.type === "results" && m.results).toEqual([
      { ok: false, error: "negative" },
      { ok: true },
      { ok: true, json: "5" },
    ]);
  });

  it("reports a missing function", () => {
    const [m] = runInFakeWorker(functionSource("const other = 1;", "solve", [[1]]));
    expect(m).toEqual({ type: "results", logs: [], missing: true, results: [] });
  });

  it("refuses function names that could inject code", () => {
    expect(isSafeIdentifier("countVowels")).toBe(true);
    expect(isSafeIdentifier("a;alert(1)")).toBe(false);
    expect(() => functionSource("", "x)//", [])).toThrow("Unsafe function name");
  });
});
