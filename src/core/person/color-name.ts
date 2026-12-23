/** Plain English names for the hex colors of a look, so no one reads "#4C78B8" (SCR-983). */

interface Hsl {
  /** 0 to 360. */
  readonly h: number;
  /** 0 to 1. */
  readonly s: number;
  /** 0 to 1. */
  readonly l: number;
}

function hsl(hex: string): Hsl | undefined {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return undefined;
  const r = parseInt(m[1] ?? "0", 16) / 255;
  const g = parseInt(m[2] ?? "0", 16) / 255;
  const b = parseInt(m[3] ?? "0", 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const sector = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: sector * 60, s, l };
}

function gray(l: number): string {
  if (l < 0.16) return "Black";
  if (l < 0.38) return "Dark gray";
  if (l < 0.66) return "Gray";
  return l < 0.85 ? "Light gray" : "White";
}

/** Orange and yellow hues, where lightness and strength make brown, tan and cream. */
function warm({ h, s, l }: Hsl): string {
  if (l > 0.82) return "Cream";
  if (l < 0.42 && (h < 40 || s < 0.5)) return l < 0.25 ? "Dark brown" : "Brown";
  if (s < 0.45) return l > 0.58 ? "Beige" : "Brown";
  if (h < 34) return "Orange";
  if (l < 0.5) return "Mustard";
  return h < 48 ? "Gold" : "Yellow";
}

/** The name of a clothing (or dyed hair) color; the text as given when it is not a hex color. */
export function colorName(hex: string): string {
  const c = hsl(hex);
  if (!c) return hex;
  const { h, s, l } = c;
  if (s < 0.14 || l < 0.08 || l > 0.93) return gray(l);
  if (h >= 12 && h < 66) return warm(c);
  return cool(h, l);
}

/** Every other hue: a name by hue, told apart by lightness. */
function cool(h: number, l: number): string {
  if (h < 12 || h >= 345) {
    if (l < 0.32) return "Dark red";
    return l > 0.68 ? "Pink" : "Red";
  }
  if (h < 90) return "Olive";
  if (h < 165) return l < 0.28 ? "Dark green" : "Green";
  if (h < 195) return "Teal";
  if (h < 250) {
    if (l < 0.34) return "Navy";
    return l > 0.68 ? "Light blue" : "Blue";
  }
  if (h < 300) return l > 0.68 ? "Lavender" : "Purple";
  return l < 0.32 ? "Plum" : "Pink";
}

/** The name of a skin tone, by how light it is. */
export function skinName(hex: string): string {
  const c = hsl(hex);
  if (!c) return hex;
  if (c.l >= 0.84) return "Fair";
  if (c.l >= 0.73) return "Light";
  if (c.l >= 0.6) return "Medium";
  if (c.l >= 0.46) return "Tan";
  return c.l >= 0.3 ? "Brown" : "Dark brown";
}

/** The name of a hair color: the usual hair words for natural tones, else {@link colorName}. */
export function hairName(hex: string): string {
  const c = hsl(hex);
  if (!c) return hex;
  const { h, s, l } = c;
  if (l < 0.11) return "Black";
  if (l > 0.9) return "White";
  if (s < 0.14) return gray(l);
  if (h < 10 || h >= 52) return colorName(hex);
  if (l >= 0.55) return "Blond";
  if (s >= 0.45 && h < 25 && l >= 0.3) return "Auburn";
  if (l < 0.25) return "Dark brown";
  return "Brown";
}
