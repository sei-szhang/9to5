import {
  err,
  type ClockPort,
  importerConfigWith,
  ok,
  type ImporterConfig,
  type ImportProfile,
  type Rect,
  type Result,
  type ScaleEstimate,
} from "../core";
import { normalize, type NormalizeOutput } from "./stages/s00-normalize";
import { classifyColors, type ClassMap } from "./stages/s01-classify";
import { detectBadges, type BadgeOutput } from "./stages/s02-badges";
import { detectOverlays, type OverlayOutput } from "./stages/s03-overlays";
import { detectText, type TextOutput } from "./stages/s04-text";
import { extractInk, type InkOutput } from "./stages/s05-ink";
import { detectDoors, type DoorOutput } from "./stages/s06-doors";
import { estimateScale } from "./stages/s07-scale";
import { occupancy, type OccupancyOutput } from "./stages/s08-occupancy";
import { detectRooms, type RoomsOutput } from "./stages/s09-rooms";
import type {
  DebugLayer,
  ImportError,
  ImportWarning,
  RasterRGBA,
  StageContext,
  StageId,
  WarningCode,
} from "./types";

/** Input of an analysis run (S0–S9). */
export interface AnalyzeInput {
  readonly raster: RasterRGBA;
  /** SHA-256 of the original file bytes (hex). */
  readonly imageHash: string;
  readonly crop?: Rect | undefined;
  readonly profile: ImportProfile;
}

/** Results of S0–S9, kept by the worker so S10–S11 and re-runs need no re-analysis. */
export interface Analysis {
  readonly config: ImporterConfig;
  readonly profile: ImportProfile;
  readonly normalized: NormalizeOutput;
  readonly classes: ClassMap;
  readonly badges: BadgeOutput;
  readonly overlays: OverlayOutput;
  readonly text: TextOutput;
  readonly ink: InkOutput;
  readonly doors: DoorOutput;
  readonly scale: ScaleEstimate & { readonly doorPx: number };
  readonly occupancy: OccupancyOutput;
  readonly rooms: RoomsOutput;
  /** Milliseconds per stage that ran (stages reused from an earlier run keep their time). */
  readonly timings: Partial<Record<StageId, number>>;
  /** Warnings per stage, so a partial re-run replaces only the re-run stages' warnings. */
  readonly warnings: Partial<Record<StageId, ImportWarning[]>>;
  /** Debug layers for the diagnostics overlay. */
  readonly layers: ReadonlyMap<string, DebugLayer>;
}

/** Options of a run. */
export interface RunOptions {
  readonly signal?: AbortSignal;
  /** Overall progress 0..1 and the running stage. */
  readonly onProgress?: (fraction: number, stage: StageId, message?: string) => void;
  /** Overrides on top of the profile's overrides (wizard "re-run with" settings). */
  readonly overrides?: Readonly<Record<string, number>>;
  /** Re-run from S5 or S7, reusing S0–S4 (or S0–S6) of this earlier analysis (doc 05 §1). */
  readonly resumeFrom?: { readonly analysis: Analysis; readonly stage: "s05-ink" | "s07-scale" };
  /** Time source for stage timings; without one, timings are 0 (domain code has no clock). */
  readonly clock?: ClockPort;
}

const NO_CLOCK: ClockPort = { now: () => 0 };

const ANALYSIS_STAGES: readonly StageId[] = [
  "s00-normalize",
  "s01-classify",
  "s02-badges",
  "s03-overlays",
  "s04-text",
  "s05-ink",
  "s06-doors",
  "s07-scale",
  "s08-occupancy",
  "s09-rooms",
];

class Aborted extends Error {}

/** Runs S0–S9 with timings, progress and abort checks between stages. */
export function analyze(
  input: AnalyzeInput,
  options: RunOptions = {},
): Result<Analysis, ImportError> {
  const config = importerConfigWith({ ...input.profile.overrides, ...options.overrides });
  const run = new StageRun(config, options);
  try {
    return ok(runStages(input, config, run, options.resumeFrom));
  } catch (e) {
    if (e instanceof Aborted) return err({ code: "IMP_E_ABORTED", message: "Import cancelled." });
    if (e instanceof StageFailure) return err(e.error);
    throw e;
  }
}

class StageFailure extends Error {
  constructor(readonly error: ImportError) {
    super(error.message);
  }
}

function runStages(
  input: AnalyzeInput,
  config: ImporterConfig,
  run: StageRun,
  resume: RunOptions["resumeFrom"],
): Analysis {
  const reuse = reuser(run, resume);
  const normalized = reuse(
    "s00-normalize",
    (a) => a.normalized,
    () => unwrap(normalize(input, config)),
  );
  const { raster } = normalized;
  const classes = reuse(
    "s01-classify",
    (a) => a.classes,
    () => classifyColors(raster, input.profile, config),
  );
  const badges = reuse(
    "s02-badges",
    (a) => a.badges,
    () => detectBadges(classes, input.profile.icons, config, run.ctx),
  );
  const overlays = reuse(
    "s03-overlays",
    (a) => a.overlays,
    () => detectOverlays(classes, badges.mask, config, run.ctx),
  );
  const text = reuse(
    "s04-text",
    (a) => a.text,
    () => detectText(raster, classes, badges.mask, overlays.overlays, config, run.ctx),
  );
  const ink = reuse(
    "s05-ink",
    (a) => a.ink,
    () =>
      extractInk(
        classes,
        badges,
        text.mask,
        overlays.overlays,
        overlays.restricted,
        config,
        run.ctx,
      ),
  );
  const doors = reuse(
    "s06-doors",
    (a) => a.doors,
    () => detectDoors(ink.walls, ink.leaves, ink.ink, config, run.ctx),
  );
  const { scale, occ, rooms } = lateStages(input, config, run, raster, {
    badges,
    overlays,
    ink,
    doors,
  });
  return {
    config,
    profile: input.profile,
    normalized,
    classes,
    badges,
    overlays,
    text,
    ink,
    doors,
    scale,
    occupancy: occ,
    rooms,
    timings: run.timings,
    warnings: run.warnings,
    layers: run.layers,
  };
}

/** Runs a stage, or keeps its earlier output when it comes before the resume stage. */
function reuser(
  run: StageRun,
  resume: RunOptions["resumeFrom"],
): <T>(stage: StageId, pick: (a: Analysis) => T, compute: () => T) => T {
  const prev = resume?.analysis;
  const from = resume ? ANALYSIS_STAGES.indexOf(resume.stage) : 0;
  return (stage, pick, compute) =>
    prev && ANALYSIS_STAGES.indexOf(stage) < from
      ? run.keep(stage, prev, pick)
      : run.stage(stage, compute);
}

/** S7–S9: always re-run (they depend on the scale and on any S5/S6 changes). */
function lateStages(
  input: AnalyzeInput,
  config: ImporterConfig,
  run: StageRun,
  size: { readonly width: number; readonly height: number },
  prev: Pick<Analysis, "badges" | "overlays" | "ink" | "doors">,
): Pick<Analysis, "scale" | "rooms"> & { occ: OccupancyOutput } {
  const { badges, overlays, ink, doors } = prev;
  const scale = run.stage("s07-scale", () =>
    estimateScale(doors.doors, input.profile.doorWidthM, config, run.ctx),
  );
  const occ = run.stage("s08-occupancy", () =>
    occupancy(size.width, size.height, doors.walls, doors.doors, config, run.ctx),
  );
  const rooms = run.stage("s09-rooms", () =>
    detectRooms(
      {
        occupancy: occ,
        overlays: overlays.overlays,
        restricted: overlays.restricted,
        badges: badges.badges,
        obstacles: ink.obstacles,
        doors: doors.doors,
        metersPerPixel: scale.metersPerPixel,
      },
      config,
      run.ctx,
    ),
  );
  return { scale, occ, rooms };
}

function unwrap<T>(r: Result<T, ImportError>): T {
  if (!r.ok) throw new StageFailure(r.error);
  return r.value;
}

/** Bookkeeping for one run: current stage, timings, warnings, layers and the stage context. */
class StageRun {
  readonly timings: Partial<Record<StageId, number>> = {};
  readonly warnings: Partial<Record<StageId, ImportWarning[]>> = {};
  readonly layers = new Map<string, DebugLayer>();
  readonly ctx: StageContext;
  private readonly clock: ClockPort;
  private current: StageId = "s00-normalize";

  constructor(
    readonly config: ImporterConfig,
    private readonly options: RunOptions,
  ) {
    this.clock = options.clock ?? NO_CLOCK;
    const signal = options.signal ?? new AbortController().signal;
    this.ctx = {
      signal,
      progress: (fraction, message) => {
        this.report(fraction, message);
      },
      warn: (code: WarningCode, message, at) => {
        const list = (this.warnings[this.current] ??= []);
        list.push(at ? { code, message, at } : { code, message });
      },
      debugLayer: (name, layer) => {
        this.layers.set(name, layer);
      },
    };
  }

  stage<T>(id: StageId, compute: () => T): T {
    if (this.ctx.signal.aborted) throw new Aborted();
    this.current = id;
    this.warnings[id] = [];
    this.report(0);
    const t0 = this.clock.now();
    const out = compute();
    this.timings[id] = this.clock.now() - t0;
    this.report(1);
    return out;
  }

  keep<T>(id: StageId, prev: Analysis, pick: (a: Analysis) => T): T {
    const time = prev.timings[id];
    if (time !== undefined) this.timings[id] = time;
    this.warnings[id] = [...(prev.warnings[id] ?? [])];
    for (const [k, v] of prev.layers) if (!this.layers.has(k)) this.layers.set(k, v);
    return pick(prev);
  }

  private report(fraction: number, message?: string): void {
    const k = ANALYSIS_STAGES.indexOf(this.current);
    this.options.onProgress?.(
      (k + Math.min(1, Math.max(0, fraction))) / ANALYSIS_STAGES.length,
      this.current,
      message,
    );
  }
}

/** All warnings of an analysis in stage order. */
export function analysisWarnings(a: Pick<Analysis, "warnings">): ImportWarning[] {
  return ANALYSIS_STAGES.flatMap((s) => a.warnings[s] ?? []);
}
