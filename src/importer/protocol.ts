import type { ImportProfile, OcrResult, Rect } from "../core";
import type { AnalysisSummary, AssembledFloor } from "./session";
import type { ImportError, StageId } from "./types";

/** Messages from the editor to the importer worker (doc 02 §5). */
export type ImporterRequest =
  | {
      readonly type: "analyze";
      readonly id: number;
      /** The original file bytes (transferred); the worker decodes and hashes them. */
      readonly file: ArrayBuffer;
      readonly mimeType: string;
      readonly profile: ImportProfile;
      readonly crop?: Rect;
      readonly overrides?: Readonly<Record<string, number>>;
    }
  | {
      readonly type: "rerun";
      readonly id: number;
      readonly stage: "s05-ink" | "s07-scale";
      readonly overrides: Readonly<Record<string, number>>;
    }
  | {
      readonly type: "assemble";
      readonly id: number;
      readonly ocr: readonly OcrResult[];
      readonly floorId: string;
    };

/** Messages from the importer worker to the editor. */
export type ImporterResponse =
  | {
      readonly type: "progress";
      readonly id: number;
      readonly fraction: number;
      readonly stage: StageId;
    }
  | { readonly type: "analyzed"; readonly id: number; readonly summary: AnalysisSummary }
  | { readonly type: "assembled"; readonly id: number; readonly floor: AssembledFloor }
  | { readonly type: "error"; readonly id: number; readonly error: ImportError };
