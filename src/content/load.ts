import { IMPORT_LIMITS, type StoredPack } from "../core";
import { validatePack, type ValidateOptions, type ValidationResult } from "./validate";

/** Reads and validates a `.9to5pack.json` file's text (FR-CNT-02). */
export async function loadPackText(text: string, options: ValidateOptions = {}): Promise<ValidationResult> {
  if (text.length > IMPORT_LIMITS.maxJsonChars) {
    return failed("The file is too large to import.");
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return failed("The file is not valid JSON.");
  }
  return validatePack(json, options);
}

/** Wraps a validated pack for storage. Throws if the result has errors (a programming error). */
export function toStoredPack(result: ValidationResult, importedAt: string): StoredPack {
  if (!result.pack || result.errors.length > 0) throw new Error("Only valid packs can be stored");
  return {
    id: result.pack.id,
    version: result.pack.version,
    title: result.pack.title,
    importedAt,
    data: result.pack,
  };
}

function failed(message: string): ValidationResult {
  return {
    pack: undefined,
    errors: [{ severity: "error", where: "file", message }],
    warnings: [],
    report: undefined,
    codeChecked: false,
  };
}
