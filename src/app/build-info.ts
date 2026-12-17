/** Build facts injected by Vite (`vite.config.ts`, issue #24). */
export interface BuildInfo {
  readonly version: string;
  /** Short commit hash, "-dirty" when built with uncommitted changes, or "dev" without git. */
  readonly hash: string;
  /** Build time `YYYY-MM-DD HH:MM UTC`. */
  readonly date: string;
}

/** The running build. */
export const BUILD: BuildInfo = {
  version: __APP_VERSION__,
  hash: __BUILD_HASH__,
  date: __BUILD_DATE__,
};

/**
 * One-line build label for the menu's status line: `9to5 0.1.0 · a1b2c3d · 2026-12-15`, or
 * `9to5 0.1.0 · dev build` when the file was built without git (D-080).
 */
export function buildLabel(info: BuildInfo = BUILD): string {
  if (info.hash === "dev" || info.hash === "") return `9to5 ${info.version} · dev build`;
  return [`9to5 ${info.version}`, info.hash, info.date].filter(Boolean).join(" · ");
}
