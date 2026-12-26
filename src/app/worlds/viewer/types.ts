import { type WorldSummary } from "../analyze";
import { type VersionProblem } from "../versions";

/** Which top tab is open. */
export type TabId = "manifest" | "blueprint" | "library" | "ai";

/** Edited file texts by name. */
export type Texts = ReadonlyMap<string, string>;

/** Labels of the top tabs. */
export const TOP_LABEL: Readonly<Record<TabId, string>> = {
  manifest: "Manifest",
  blueprint: "Blueprint",
  library: "Library",
  ai: "Create from AI",
};

/** The sections in the order of their tabs. */
export const SECTIONS = ["blueprint", "manifest", "library"] as const;

/** One of the two groups of tabs. */
export type Section = (typeof SECTIONS)[number];

/** A tab: an element, its files and its label. */
export interface Link {
  readonly name: string;
  readonly label: string;
  readonly section: Section;
  /** True for an element that uses the current one, rather than one the current one uses. */
  readonly back?: boolean;
}

/** The world's binary files (models, pictures, sounds), added on disk (SCR-1790). */
export interface AssetsProps {
  readonly files: ReadonlyMap<string, Uint8Array>;
}

/** What the tabs of a file need. */
export interface FilesProps {
  /** Set in the Library only: it has the Objects and Minigames tabs. */
  readonly assets?: AssetsProps;
  /** Why "Create from AI" is off: it includes the current content, so that must be saved. */
  readonly aiOff?: string | undefined;
  /** The world's picture files, for the Images and Pictures previews (SCR-550). */
  readonly images: AssetsProps;
  readonly files: readonly string[];
  readonly section: Section;
  readonly empty: string;
  readonly row: WorldSummary;
  readonly texts: Texts;
  readonly baseline: Texts;
  readonly epoch: number;
  readonly readOnly: boolean;
  readonly formatOf: (name: string) => string | undefined;
  readonly labels: ReadonlyMap<string, string>;
  readonly problems: readonly VersionProblem[];
  readonly links: (name: string) => readonly Link[];
  readonly onGo: (name: string) => void;
  readonly onChange: (name: string, text: string) => void;
  readonly onSave: (name: string) => void;
  readonly onDiscard: (name: string) => void;
  /** The `.world`, and several files at once, for the visual editors (#152). */
  readonly metaFile: string;
  readonly dirtyIn: (names: readonly string[]) => string[];
  readonly onSaveMany: (names: readonly string[]) => void;
  readonly onDiscardMany: (names: readonly string[]) => void;
}

/** Why Play, View, Test and Create from AI are off. */
export const UNSAVED = "Save or discard your changes first.";

/** The furnishing bank's file name. */
export const FURNISHING_BANK = "9to5-furnishing-bank";

/** The image bank's file name. */
export const IMAGE_BANK = "9to5-image-bank";

/** The audio bank's file name. */
export const AUDIO_BANK = "9to5-audio-bank";
