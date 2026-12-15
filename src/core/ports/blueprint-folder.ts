/** Access state of the remembered blueprint folder. */
export type FolderPermission = "granted" | "prompt" | "denied";

/** What the app knows about the remembered blueprint folder. Browsers expose its name, not its path. */
export interface BlueprintFolderInfo {
  readonly name: string;
  readonly permission: FolderPermission;
}

/**
 * A folder of floor plan screenshots outside the app, chosen once and remembered in this browser
 * (SCR-013). The editor (M4) lists screenshots from it instead of asking for each file.
 */
export interface BlueprintFolderPort {
  /** False when the browser has no directory picker (File System Access API). */
  readonly supported: boolean;
  /** The remembered folder, if any. Never prompts. */
  current(): Promise<BlueprintFolderInfo | undefined>;
  /** Shows the folder picker and remembers the choice; resolves undefined when cancelled. */
  choose(): Promise<BlueprintFolderInfo | undefined>;
  /**
   * Image files (PNG, WebP, JPEG) directly in the folder, sorted by name. Asks for read access
   * if the browser needs it again, so call it from a user gesture. Empty when there is no folder
   * or access is refused.
   */
  listImages(): Promise<File[]>;
  /** Forgets the folder. */
  forget(): Promise<void>;
}
