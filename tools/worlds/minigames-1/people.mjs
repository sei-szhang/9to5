// The players of Minigames 1: nine a path, so no first name comes twice (Meeting Memory shows
// only first names).
export const FIRST_NAMES = `Ada Bo Cass Dion Eli Fay Gus Hana Ivo Jun Kira Lev Mira Nils Oona Pax
Quin Rhea Sven Tova Uma Vik Wade Xena Yara Zed Abel Bree Cyd Dara Emil Flo Greta Hugo Ines Jory
Kenji Lola Mack Nola Otis Pia Raf Saga Tam Ulla Vera Wim Xavi Yuri Zola Arlo Bina Cato Dot Ezra
Fern Gil Hollis Ida Jax Kaya Lars Moss Nia Ozzy Posy Remy Sana Teo Uri Vada Wren Yael Zane Aldo
Bex Cleo Dev Etta Finn Gwen Hal Isla Jed Kit Lux Mabel Ned Opal Pim Ravi Suki Tor Ursa Van Willa
Ximo Yves Zuri Amos Blythe Cruz Dax Elke Fitz Gigi Heidi Iker Juno`.split(/\s+/);

export const LAST_NAMES = [
  "Okafor",
  "Vale",
  "Marlow",
  "Quill",
  "Castell",
  "Bright",
  "Holloway",
  "Reyes",
  "Tanaka",
  "Lindqvist",
  "Moreau",
  "Baptiste",
  "Novak",
];

export const SAYINGS = [
  "Ready when you are.",
  "No pressure. Some pressure.",
  "I have seen quicker.",
  "Take a breath first.",
  "One go each.",
  "Watch the clock.",
  "You look warmed up.",
  "Eyes on the game.",
  "I never lose. Often.",
  "Go on, then.",
  "Steady hands now.",
];

const TOPS = ["t-shirt", "long-shirt", "hoodie", "sleeveless", "suit"];
const SKIN = ["#f1c9a5", "#f1c27d", "#c68642", "#8d5524", "#5c3a21"];
const SHIRTS = ["#C46A39", "#4C78B8", "#2f7d4f", "#8a6f4e", "#7A4FA3", "#b23b4f", "#3f7f8f"];
const HAIR = ["#2b1b12", "#6b3e26", "#a0522d", "#1a1a1a", "#c9a24a", "#8b2f1c"];
const HEIGHTS = ["short", "medium", "tall"];
const SIZES = ["small", "medium", "large"];

/** The look of player `n`; a master wears a suit in the path's color. */
export const LOOKS = (n, master, color) => ({
  top: master ? "suit" : TOPS[n % TOPS.length],
  height: HEIGHTS[(n + Math.floor(n / 3)) % 3],
  size: SIZES[(n + Math.floor(n / 9)) % 3],
  skinColor: SKIN[(n * 3) % SKIN.length],
  clothingColor: master ? color : SHIRTS[(n * 2) % SHIRTS.length],
  hair: n % 11 !== 7,
  hairColor: HAIR[(n * 5) % HAIR.length],
});
