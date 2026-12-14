/**
 * Content packs as storage sees them. Packs are validated by the `content` module before they
 * are stored; storage keeps the document opaque because `core` cannot depend on `content` (D-021).
 */
export interface StoredPack {
  readonly id: string;
  readonly version: string;
  readonly title: string;
  readonly importedAt: string;
  /** The validated pack document. */
  readonly data: unknown;
}

/** Short description of a pack for lists. */
export interface PackSummary {
  readonly id: string;
  readonly version: string;
  readonly title: string;
  /** True for packs bundled in the app (not stored in IndexedDB). */
  readonly bundled: boolean;
}
