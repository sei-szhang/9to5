/**
 * The fonts of the styles: in the file itself, or beside the page in the hosted version (the game
 * loads nothing from elsewhere).
 */
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff2?inline";
import inter600 from "@fontsource/inter/files/inter-latin-600-normal.woff2?inline";
import bangers from "@fontsource/bangers/files/bangers-latin-400-normal.woff2?inline";
import comic from "@fontsource/comic-neue/files/comic-neue-latin-700-normal.woff2?inline";
import pixel from "@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?inline";

import cinzel from "@fontsource/cinzel/files/cinzel-latin-700-normal.woff2?inline";

import hand from "@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2?inline";
import typewriter from "@fontsource/special-elite/files/special-elite-latin-400-normal.woff2?inline";
import round from "@fontsource/fredoka/files/fredoka-latin-600-normal.woff2?inline";
import orbit from "@fontsource/orbitron/files/orbitron-latin-700-normal.woff2?inline";
import tech from "@fontsource/rajdhani/files/rajdhani-latin-600-normal.woff2?inline";

const FACES = [
  { family: "9to5 Inter", weight: "400", source: inter400 },
  { family: "9to5 Hand", weight: "400", source: hand },
  { family: "9to5 Typewriter", weight: "400", source: typewriter },
  { family: "9to5 Round", weight: "600", source: round },
  { family: "9to5 Orbit", weight: "700", source: orbit },
  { family: "9to5 Tech", weight: "600", source: tech },
  { family: "9to5 Cinzel", weight: "700", source: cinzel },
  { family: "9to5 Inter", weight: "600", source: inter600 },
  { family: "9to5 Bangers", weight: "400", source: bangers },
  { family: "9to5 Comic", weight: "700", source: comic },
  { family: "9to5 Pixel", weight: "400", source: pixel },
];

let loading: Promise<void> | undefined;
let ready = false;

/** Whether the fonts can be drawn with already. */
export function fontsReady(): boolean {
  return ready;
}

/** Registers the fonts once; resolves when text drawn on a canvas can use them. */
export function loadStyleFonts(): Promise<void> {
  loading ??= Promise.all(
    FACES.map(async ({ family, weight, source }) => {
      const face = new FontFace(family, `url(${source})`, { weight });
      document.fonts.add(await face.load());
    }),
  ).then(
    () => {
      ready = true;
    },
    // Without them the system font draws the same words.
    () => undefined,
  );
  return loading;
}
