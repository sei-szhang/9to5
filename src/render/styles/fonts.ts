/** The fonts of the styles, built into the file (the game loads nothing from elsewhere). */
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff2?inline";
import inter600 from "@fontsource/inter/files/inter-latin-600-normal.woff2?inline";
import bangers from "@fontsource/bangers/files/bangers-latin-400-normal.woff2?inline";
import comic from "@fontsource/comic-neue/files/comic-neue-latin-700-normal.woff2?inline";
import pixel from "@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?inline";

import cinzel from "@fontsource/cinzel/files/cinzel-latin-700-normal.woff2?inline";

const FACES = [
  { family: "9to5 Inter", weight: "400", source: inter400 },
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
