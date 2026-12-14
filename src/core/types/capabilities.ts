/** Capabilities probed at startup (FR-PLT-04). */
export type CapabilityId =
  "webgl2" | "indexedDb" | "persistentStorage" | "workers" | "wasm" | "ocr" | "clipboardImages";

/** Probe outcome. `degraded` means the app works with a documented fallback. */
export type CapabilityState = "ok" | "degraded" | "missing";

/** Result of probing one capability. */
export interface CapabilityStatus {
  readonly id: CapabilityId;
  readonly label: string;
  readonly state: CapabilityState;
  readonly detail: string;
  /** What the app does instead when the capability is not fully available. */
  readonly fallback?: string;
}

/** All probe results plus the page context they were taken in. */
export interface CapabilityReport {
  readonly protocol: "file" | "http" | "other";
  readonly userAgent: string;
  readonly items: readonly CapabilityStatus[];
}
