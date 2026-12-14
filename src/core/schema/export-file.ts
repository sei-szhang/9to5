import { z } from "zod";
import { IMPORT_LIMITS } from "../config/app-config";
import { domainError, err, ok, type Result } from "../result";
import type { BuildingSpec } from "./building";
import { parseBuilding, parseProfile, type LoadFailure } from "./documents";
import type { ImportProfile } from "./profile";

/** `format` value of an exported building (doc 03 §6). */
export const BUILDING_EXPORT_FORMAT = "9to5-building";

/** Embedded image: a base64 data URL of a PNG, JPEG or WebP image. */
const imageDataUrl = z.string().regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/, {
  error: "must be a base64 PNG, JPEG or WebP data URL",
});

/** Envelope of a `.9to5.json` file. Building and profile are validated separately. */
const exportEnvelopeSchema = z.strictObject({
  format: z.literal(BUILDING_EXPORT_FORMAT),
  formatVersion: z.literal(1),
  building: z.unknown(),
  profile: z.unknown(),
  images: z.record(z.string(), imageDataUrl).optional(),
});

/** Contents of a `.9to5.json` file. */
export interface BuildingExport {
  readonly building: BuildingSpec;
  readonly profile: ImportProfile;
  /** Present only if the user opted in (NFR-PRIV-01). Keyed by image hash. */
  readonly images?: Readonly<Record<string, string>>;
}

/** Serializes a building export. Images are included only when given (FR-BLD-02). */
export function serializeBuildingExport(data: BuildingExport): string {
  return JSON.stringify(
    {
      format: BUILDING_EXPORT_FORMAT,
      formatVersion: 1,
      building: data.building,
      profile: data.profile,
      ...(data.images && Object.keys(data.images).length > 0 ? { images: data.images } : {}),
    },
    null,
    2,
  );
}

/** Parses and validates an untrusted `.9to5.json` file (NFR-SEC-01). */
export function parseBuildingExport(text: string): Result<BuildingExport, LoadFailure> {
  if (text.length > IMPORT_LIMITS.maxJsonChars) {
    return err({
      ...domainError("EXPORT_TOO_LARGE", "The file is too large to import."),
      issues: [],
    });
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return err({ ...domainError("EXPORT_NOT_JSON", "The file is not valid JSON."), issues: [] });
  }
  const envelope = exportEnvelopeSchema.safeParse(json);
  if (!envelope.success) {
    const issue = envelope.error.issues[0];
    return err({
      ...domainError(
        "EXPORT_FORMAT",
        `Not a 9to5 building file (${issue?.path.join(".") ?? ""}: ${issue?.message ?? ""}).`,
      ),
      issues: [],
    });
  }
  const building = parseBuilding(envelope.data.building);
  if (!building.ok) return building;
  const profile = parseProfile(envelope.data.profile);
  if (!profile.ok) return profile;
  return ok({
    building: building.value,
    profile: profile.value,
    ...(envelope.data.images ? { images: envelope.data.images } : {}),
  });
}
