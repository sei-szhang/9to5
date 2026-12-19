import { CODE_RUNNER_CONFIG, type CodeRunnerPort } from "../../../core";
import { validatePack, type ContentPack } from "../../../content";
import type { SpikeResult } from "../spike-types";

/** Snippet that would run forever without the time limit. */
const INFINITE_LOOP = "while (true) {}";
/** Prints the type of each API the sandbox must remove. */
const BLOCKED_PROBE = ["fetch", "XMLHttpRequest", "WebSocket", "importScripts", "indexedDB"]
  .map((name) => `console.log("${name}=" + typeof ${name});`)
  .join("\n");

/**
 * SP-5: runs every challenge of the sample pack in the blob-worker sandbox, checks that an
 * infinite loop is stopped in time and that network and storage APIs are unavailable.
 */
export async function runSp5(
  runner: CodeRunnerPort,
  pack: ContentPack | undefined,
): Promise<SpikeResult> {
  const started = performance.now();
  if (!pack) throw new Error("Import a content pack in Settings first; none is bundled.");
  const validation = await validatePack(pack, { codeRunner: runner });
  const loop = await runner.runSnippet({
    code: INFINITE_LOOP,
    timeLimitMs: CODE_RUNNER_CONFIG.timeLimitMs,
  });
  const loopStopped =
    !loop.ok &&
    loop.failure === "timeout" &&
    loop.durationMs <= CODE_RUNNER_CONFIG.sp5MaxTerminateMs;
  const probe = await runner.runSnippet({
    code: BLOCKED_PROBE,
    timeLimitMs: CODE_RUNNER_CONFIG.timeLimitMs,
  });
  const blocked = probe.ok && probe.output.split("\n").every((line) => line.endsWith("=undefined"));
  const codeChallenges = pack.challenges.filter((c) => c.format !== "bug").length;
  const pass = validation.errors.length === 0 && loopStopped && blocked;
  return {
    id: "sp5",
    pass,
    summary: pass
      ? `${codeChallenges} challenges ran correctly; an infinite loop was stopped after ${Math.round(loop.durationMs)} ms.`
      : "The sandbox did not meet every condition. See the details.",
    details: {
      protocol: location.protocol,
      challengesRun: codeChallenges,
      challengeErrors: validation.errors.length,
      loopStoppedMs: Math.round(loop.durationMs),
      loopStopped,
      networkAndStorageBlocked: blocked,
      blockedProbe: probe.ok ? probe.output.replace(/\n/g, " ") : probe.message,
    },
    durationMs: performance.now() - started,
  };
}
