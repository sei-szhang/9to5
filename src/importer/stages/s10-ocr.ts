import type { ImportProfile, OcrResult, TextRecognizerPort } from "../../core";
import type { OcrCrop, TextRegion } from "../types";

/** Pattern tag of a recognized text (doc 03 `TextItem.pattern`). */
export type TextPattern = "room-number" | "prefixed-number" | "word" | "area" | "other";

/** A normalized OCR result for one text region (S10). */
export interface RecognizedText {
  readonly id: string;
  readonly rawText: string;
  readonly text: string;
  readonly confidence: number;
  readonly pattern: TextPattern;
}

const LOOK_ALIKES: Readonly<Record<string, string>> = {
  O: "0",
  I: "1",
  L: "1",
  S: "5",
  B: "8",
  Z: "2",
};
const SUBSTITUTION_PENALTY = 0.1;
const AREA_PATTERN = /\d+\s?(SF|SQ ?FT)/;
const WORD_PATTERN = /^[A-Z][A-Z .()…&/-]*$/;

/**
 * S10 — sends the crops to the recognizer (single line, profile whitelist). An unavailable
 * recognizer yields empty texts, so the wizard asks for labels (doc 05 S10, spike SP-1 fallback).
 */
export async function recognizeCrops(
  crops: readonly OcrCrop[],
  port: TextRecognizerPort | undefined,
  profile: ImportProfile,
): Promise<OcrResult[]> {
  if (!port?.available || crops.length === 0) {
    return crops.map((c) => ({ id: c.id, text: "", confidence: 0 }));
  }
  return port.recognize(crops, { whitelist: profile.ocr.whitelist, singleLine: true });
}

/** S10 normalization and pattern tags for every text region (missing results become ""). */
export function normalizeTexts(
  regions: readonly TextRegion[],
  results: readonly OcrResult[],
  profile: ImportProfile,
): RecognizedText[] {
  const byId = new Map(results.map((r) => [r.id, r]));
  const patterns = profile.ocr.labelPatterns.map((p) => new RegExp(p));
  return regions.map((region) => {
    const r = byId.get(region.id);
    return normalizeText(region.id, r?.text ?? "", r?.confidence ?? 0, patterns);
  });
}

/** Trim, uppercase, collapse spaces, "..." → "…", look-alike substitution in digit positions. */
export function normalizeText(
  id: string,
  rawText: string,
  confidence: number,
  labelPatterns: readonly RegExp[],
): RecognizedText {
  const base = rawText
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ")
    .replace(/\.\.\./g, "…");
  let text = base;
  let conf = clamp01(confidence);
  if (base && !labelPatterns.some((p) => p.test(base))) {
    const fixed = substituteLookAlikes(base, labelPatterns);
    if (fixed !== undefined) {
      text = fixed;
      conf = clamp01(conf - SUBSTITUTION_PENALTY);
    }
  }
  return { id, rawText, text, confidence: conf, pattern: patternOf(text, labelPatterns) };
}

/**
 * Tries look-alike substitutions so the text matches a label pattern. Digit positions are the
 * characters that sit in a run with at least one digit, or the whole token when it has no letter
 * a pattern could keep. Returns undefined when no substitution makes a match.
 */
function substituteLookAlikes(text: string, patterns: readonly RegExp[]): string | undefined {
  const all = substituteAll(text);
  if (patterns.some((p) => p.test(all))) return all;
  // Keep a leading letter prefix (e.g. "A1O2" → "A102").
  const m = /^([A-Z]{1,3}[- ]?)(.*)$/.exec(text);
  if (m) {
    const tail = substituteAll(m[2] ?? "");
    const candidate = (m[1] ?? "") + tail;
    if (patterns.some((p) => p.test(candidate))) return candidate;
  }
  return undefined;
}

function substituteAll(text: string): string {
  return text.replace(/[OILSBZ]/g, (c) => LOOK_ALIKES[c] ?? c);
}

/** Pattern tag: first label pattern = room number, the others = prefixed numbers. */
export function patternOf(text: string, labelPatterns: readonly RegExp[]): TextPattern {
  if (!text) return "other";
  if (labelPatterns[0]?.test(text)) return "room-number";
  if (labelPatterns.slice(1).some((p) => p.test(text))) return "prefixed-number";
  if (AREA_PATTERN.test(text)) return "area";
  if (WORD_PATTERN.test(text)) return "word";
  return "other";
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}
