import {
  err,
  type ClockPort,
  type ImportProfile,
  type OcrResult,
  type Rect,
  type Result,
} from "../core";
import { renderDiagnostics } from "./diagnostics";
import { analyze, type Analysis, type RunOptions } from "./runner";
import { assemble, type FloorDraft } from "./stages/s11-assemble";
import { normalizeTexts } from "./stages/s10-ocr";
import type { ImportError, OcrCrop, RasterRGBA, StageId } from "./types";

/** Summary of an analysis sent to the editor with the OCR crops. */
export interface AnalysisSummary {
  readonly width: number;
  readonly height: number;
  readonly crops: OcrCrop[];
  readonly timingsMs: Partial<Record<StageId, number>>;
}

/** Result of assembling a floor: the draft and its diagnostics overlay. */
export interface AssembledFloor {
  readonly draft: FloorDraft;
  readonly overlay: RasterRGBA;
}

/**
 * One floor import, as run inside the importer worker (doc 02 §5): analyze (S0–S9), optionally
 * re-run from S5 or S7 with new overrides, then assemble with OCR results (S10–S11). Keeps the last
 * analysis so the large intermediate data never crosses the worker boundary.
 */
export class ImportSession {
  /** @param clock Time source for the diagnostics timings (the worker passes `performance`). */
  constructor(private readonly clock: ClockPort = { now: () => 0 }) {}

  private analysis: Analysis | undefined;
  private raster: RasterRGBA | undefined;
  private input: { imageHash: string; crop?: Rect | undefined; profile: ImportProfile } | undefined;

  /** S0–S9 on a decoded image. */
  analyze(
    raster: RasterRGBA,
    imageHash: string,
    profile: ImportProfile,
    options: RunOptions & { crop?: Rect } = {},
  ): Result<AnalysisSummary, ImportError> {
    this.raster = raster;
    this.input = { imageHash, crop: options.crop, profile };
    const r = analyze(
      { raster, imageHash, crop: options.crop, profile },
      { clock: this.clock, ...options },
    );
    return this.keep(r);
  }

  /** Re-runs from S5 or S7 with new overrides, reusing the earlier stages. */
  rerun(
    stage: "s05-ink" | "s07-scale",
    overrides: Readonly<Record<string, number>>,
    options: Omit<RunOptions, "resumeFrom" | "overrides"> = {},
  ): Result<AnalysisSummary, ImportError> {
    if (!this.analysis || !this.raster || !this.input) return noAnalysis();
    const r = analyze(
      { raster: this.raster, ...this.input },
      { clock: this.clock, ...options, overrides, resumeFrom: { analysis: this.analysis, stage } },
    );
    return this.keep(r);
  }

  /** S10 normalization and S11 assembly with the OCR results, plus the diagnostics overlay. */
  assemble(ocr: readonly OcrResult[], floorId: string): Result<AssembledFloor, ImportError> {
    const a = this.analysis;
    if (!a) return noAnalysis();
    const texts = normalizeTexts(a.text.regions, ocr, a.profile);
    const draft = assemble(a, texts, floorId, this.clock);
    return { ok: true, value: { draft, overlay: renderDiagnostics(a.normalized.raster, draft) } };
  }

  private keep(r: Result<Analysis, ImportError>): Result<AnalysisSummary, ImportError> {
    if (!r.ok) return r;
    this.analysis = r.value;
    const { raster } = r.value.normalized;
    return {
      ok: true,
      value: {
        width: raster.width,
        height: raster.height,
        crops: r.value.text.crops,
        timingsMs: r.value.timings,
      },
    };
  }
}

function noAnalysis(): Result<never, ImportError> {
  return err({ code: "IMP_E_EMPTY", message: "No image has been analyzed yet." });
}
