import { BUILTIN_URLS } from "../../game";
import { BUILTIN_CLIPS } from "../../workweek";
import { TRACKS } from "../menu/menu-player";
import { bundledFolders, type WorldFolder } from "../worlds/bundled";

/** One line of the credits: what, and who made it. */
export interface Credit {
  readonly what: string;
  readonly who?: string;
  readonly href?: string;
}

/** A part of the credits, under one heading. */
export interface CreditSection {
  readonly heading: string;
  readonly lines: readonly Credit[];
}

/** The person behind the game, credited by name here only (SCR-2160). */
const HUMAN = "Shen Zhang";
const AI = "Claude (Anthropic)";

const role = (heading: string, ...names: readonly string[]): CreditSection => ({
  heading,
  lines: names.map((what) => ({ what })),
});

/** The music a shipped world brings, from its audio bank. */
function worldMusic(folder: WorldFolder): CreditSection | undefined {
  const bank = folder.files.get("lib/audio-bank.json") as
    | { clips?: readonly { kind?: string; label?: string; id: string; credit?: string }[] }
    | undefined;
  const lines = (bank?.clips ?? [])
    .filter((c) => c.kind === "music" && c.credit)
    .map((c) => ({ what: c.label ?? c.id, who: c.credit ?? "" }));
  if (lines.length === 0) return undefined;
  const world = [...folder.files].find(([path]) => path.endsWith(".world"))?.[1];
  const name = (world as { name?: string } | undefined)?.name ?? folder.id;
  return { heading: `Music: ${name}`, lines };
}

/** The songs, from the same data the players credit them from: the menus', then each world's. */
export function musicCredits(): CreditSection[] {
  const menus: CreditSection = {
    heading: "Music: main menu",
    lines: TRACKS.map((t) => ({ what: t.label, who: t.credit ?? "" })),
  };
  const worlds = bundledFolders()
    .filter((f) => f.shelf !== "tutorial")
    .map(worldMusic)
    .filter((s) => s !== undefined);
  return [menus, ...worlds];
}

/** The greeting voices, while the build holds them (their folder may be removed). */
function voiceCredits(): CreditSection[] {
  if (!BUILTIN_CLIPS.some((c) => c.credit === "ElevenLabs" && BUILTIN_URLS.has(c.id))) return [];
  return [
    {
      heading: "Greeting voices",
      lines: [{ what: "ElevenLabs (elevenlabs.io)", href: "https://elevenlabs.io" }],
    },
  ];
}

/** The whole roll, in the order it scrolls. */
export function creditSections(): CreditSection[] {
  return [
    role("Created and directed by", HUMAN),
    role("Game design", HUMAN, AI),
    role("Programming", AI),
    role("Worlds and writing", AI),
    role("Art and 3D models", AI),
    role("Sound effects", AI),
    role("Music direction", HUMAN),
    ...musicCredits(),
    ...voiceCredits(),
    role("Playtesting", HUMAN, `Simulated players by ${AI}`),
    role("Synthetic test floor plans", "ChatGPT (OpenAI)"),
    {
      heading: "Fonts",
      lines: [
        { what: "Inter", who: "The Inter Project Authors" },
        { what: "Bangers", who: "The Bangers Project Authors" },
        { what: "Comic Neue", who: "The Comic Neue Project Authors" },
        { what: "Press Start 2P", who: "CodeMan38" },
        { what: "Cinzel", who: "The Cinzel Project Authors" },
        { what: "Patrick Hand, Fredoka, Orbitron, Rajdhani", who: "SIL Open Font License" },
        { what: "Special Elite", who: "Apache License 2.0" },
      ],
    },
    role("Built with", "Preact", "Three.js", "Zod", "qrcode-generator", "Vite", "TypeScript"),
  ];
}
