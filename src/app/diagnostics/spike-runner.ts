import { signal, type ReadonlySignal } from "@preact/signals";
import type { AppServices } from "../composition-root";
import type { SpikeId, SpikeResult } from "./spike-types";
import { runSp1 } from "./spikes/sp1-ocr";
import { runSp2 } from "./spikes/sp2-storage";
import { runSp3 } from "./spikes/sp3-llm";
import { runSp4 } from "./spikes/sp4-webgl";
import { runSp5 } from "./spikes/sp5-sandbox";

/** Options for a spike run. */
export interface SpikeRunOptions {
  /** SP-2 only: delete the marker first. */
  readonly reset?: boolean;
}

/** Runs spikes, records the latest result of each, and reports progress in the status area. */
export class SpikeRunner {
  private readonly latest = signal<Partial<Record<SpikeId, SpikeResult>>>({});
  private readonly running = signal<SpikeId | null>(null);

  constructor(private readonly services: AppServices) {}

  /** Latest result per spike. */
  get results(): ReadonlySignal<Partial<Record<SpikeId, SpikeResult>>> {
    return this.latest;
  }

  /** Spike currently running, if any. */
  get active(): ReadonlySignal<SpikeId | null> {
    return this.running;
  }

  /** Runs one spike. Failures become a failed result, never an exception. */
  async run(id: SpikeId, options: SpikeRunOptions = {}): Promise<SpikeResult> {
    const task = this.services.status.startTask(`Running ${id.toUpperCase()}`);
    this.running.value = id;
    const started = performance.now();
    let result: SpikeResult;
    try {
      result = await this.dispatch(id, options);
    } catch (error) {
      result = {
        id,
        pass: false,
        summary: error instanceof Error ? error.message : String(error),
        details: {},
        durationMs: performance.now() - started,
      };
    } finally {
      task.done();
      this.running.value = null;
    }
    this.latest.value = { ...this.latest.value, [id]: result };
    const verdict = result.pass === null ? "needs a follow-up" : result.pass ? "passed" : "failed";
    this.services.logger.info("diagnostics", `${id.toUpperCase()} ${verdict}: ${result.summary}`);
    return result;
  }

  private dispatch(id: SpikeId, options: SpikeRunOptions): Promise<SpikeResult> {
    switch (id) {
      case "sp1":
        return runSp1(this.services.ocr());
      case "sp2":
        return runSp2(options.reset ?? false);
      case "sp3":
        return runSp3(this.services.llm, this.services.settings.settings.value);
      case "sp4":
        return runSp4();
      case "sp5":
        return this.services.packs
          .get("sample-engineering")
          .then((pack) => runSp5(this.services.codeRunner, pack));
    }
  }
}

/** Automation hook used by `npm run spikes` (tools/spikes). Diagnostics only. */
export interface DiagnosticsHook {
  run(id: SpikeId, options?: SpikeRunOptions): Promise<SpikeResult>;
}

declare global {
  var __nineToFiveDiagnostics: DiagnosticsHook | undefined;
}

/** Exposes the runner to browser automation. */
export function exposeDiagnostics(runner: SpikeRunner): void {
  globalThis.__nineToFiveDiagnostics = { run: (id, options) => runner.run(id, options) };
}
