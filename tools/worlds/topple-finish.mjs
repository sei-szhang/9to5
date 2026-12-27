// Topple & Co. is written by hand, not built. This gives its pictures the Lifelike finish: every
// flat color gets a lit side and a shaded side, things cast soft shadows, and the whole print has
// paper grain and the light of one lamp. Running it again changes nothing.
//
//   node tools/worlds/topple-finish.mjs && npx prettier --write content/story/topple-and-co/lib
import { readFileSync, writeFileSync } from "node:fs";
import { dark, light } from "./studio.mjs";

const FILE = "content/story/topple-and-co/lib/image-bank.json";
const MARK = "data-finish='lifelike'";
const SHAPES = "rect|circle|ellipse|polygon|path";

export function finish(svg) {
  if (svg.includes(MARK)) return svg;
  const [, open, w, h, body] =
    /^(<svg\b[^>]*viewBox='0 0 ([\d.]+) ([\d.]+)'[^>]*)>([\s\S]*)<\/svg>$/.exec(svg);
  const gradients = new Map();
  const lit = (color) => {
    if (!gradients.has(color)) gradients.set(color, `f${String(gradients.size)}`);
    return `url(#${gradients.get(color)})`;
  };
  const background = new RegExp(`^<rect width='${w}' height='${h}'[^>]*/>`).exec(body)?.[0];
  let first = true;
  const painted = body.replace(new RegExp(`<(${SHAPES}|g)\\b[^>]*>`, "g"), (tag) => {
    const out = tag.replace(/ fill='(#[0-9a-fA-F]{6})'/, (_, c) => ` fill='${lit(c)}'`);
    const isBackground = first && background !== undefined;
    first = false;
    if (isBackground || tag.startsWith("<g") || !/ fill='#/.test(tag)) return out;
    return out.replace(/^<\w+/, (name) => `${name} filter='url(#cast)'`);
  });
  const size = Math.max(Number(w), Number(h));
  const defs =
    [...gradients]
      .map(
        ([c, id]) =>
          `<linearGradient id='${id}' x1='0' y1='0' x2='.7' y2='1'><stop offset='0' stop-color='${light(c, 0.24)}'/><stop offset='.5' stop-color='${c}'/><stop offset='1' stop-color='${dark(c, 0.24)}'/></linearGradient>`,
      )
      .join("") +
    `<filter id='cast' filterUnits='userSpaceOnUse' x='${String(-size)}' y='${String(-size)}' width='${String(size * 3)}' height='${String(size * 3)}'><feDropShadow dx='1.2' dy='2.2' stdDeviation='1.8' flood-color='#2a1a08' flood-opacity='.35'/></filter>` +
    `<filter id='grain' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='7' result='n'/><feColorMatrix in='n' type='matrix' values='0 0 0 0 .35 0 0 0 0 .27 0 0 0 0 .16 0 0 0 .5 -.1' result='t'/><feComposite in='t' in2='SourceAlpha' operator='in' result='g'/><feMerge><feMergeNode in='SourceGraphic'/><feMergeNode in='g'/></feMerge></filter>` +
    `<radialGradient id='lamp' cx='.28' cy='.2' r='.95'><stop offset='0' stop-color='#fff6da' stop-opacity='.28'/><stop offset='.5' stop-color='#fff6da' stop-opacity='0'/><stop offset='1' stop-color='#2a1a08' stop-opacity='.26'/></radialGradient>`;
  const lamp = background ? `<rect width='${w}' height='${h}' fill='url(#lamp)'/>` : "";
  return `${open} ${MARK}><defs>${defs}</defs><g filter='url(#grain)'>${painted}</g>${lamp}</svg>`;
}

const bank = JSON.parse(readFileSync(FILE, "utf8"));
for (const image of bank.images) if (image.svg) image.svg = finish(image.svg);
writeFileSync(FILE, `${JSON.stringify(bank, null, 2)}\n`);
console.log(`${String(bank.images.length)} pictures finished`);
