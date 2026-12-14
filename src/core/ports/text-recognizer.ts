/** A grayscale crop to recognize (doc 05 S4/S10). */
export interface TextCrop {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  /** Row-major 8-bit luminance, dark text on a light background. */
  readonly gray: Uint8Array;
}

/** Recognition options. */
export interface OcrOptions {
  /** Characters the recognizer may return; empty means unrestricted. */
  readonly whitelist?: string;
  /** Treat each crop as a single text line. */
  readonly singleLine?: boolean;
}

/** Recognized text for one crop. */
export interface OcrResult {
  readonly id: string;
  readonly text: string;
  /** 0..1 */
  readonly confidence: number;
}

/** Recognizes text in small grayscale crops (doc 02 §4). */
export interface TextRecognizerPort {
  readonly available: boolean;
  recognize(crops: readonly TextCrop[], options: OcrOptions): Promise<OcrResult[]>;
  dispose(): Promise<void>;
}
