import type { Shelf, WorldSummary } from "./analyze";
import type { WorldClip } from "./audio-library";

/** A sound of a shipped world as the hosted catalog holds it: with the address of its file. */
export type CatalogSound = WorldClip & { readonly url?: string | undefined };

/**
 * A world folder: its id (`preset/<name>` for a shipped one, or `user/<name>`) and its files by
 * path. The id does not say whether a shipped world is Test, Story or Challenge, so links and progress
 * stay the same when it moves between them (SCR-600).
 */
export interface WorldFolder {
  readonly id: string;
  /** The class of a shipped world; absent for your own. */
  readonly shelf?: Shelf;
  /** Parsed JSON files (and the `.world`) by path in the folder (`lib/people-bank.json`). */
  readonly files: ReadonlyMap<string, unknown>;
  /** GLBs by path in the folder (`lib/assets/chair.glb`). */
  readonly assets: ReadonlyMap<string, Uint8Array>;
  /**
   * Web build only (SCR-1280): sound files of a shipped world that are beside the page instead
   * of in `assets`, as URLs by path in the folder. {@link withSongs} downloads them.
   */
  readonly songs?: ReadonlyMap<string, string>;
  /**
   * Files that are not valid JSON, as their raw text (SCR-131): the editor loads them as text and
   * the problem list names them, so they can be fixed and saved there.
   */
  readonly raw?: ReadonlyMap<string, string>;
  /** Bytes of every file in the folder, of any kind, as stored. */
  readonly bytes?: number;
  /** Hosted version: what is known of a shipped world before it is downloaded (SCR-2550). */
  readonly catalog?: {
    readonly summary: WorldSummary;
    readonly maxPp: Readonly<Record<string, number>>;
    readonly sounds: readonly CatalogSound[];
  };
}
