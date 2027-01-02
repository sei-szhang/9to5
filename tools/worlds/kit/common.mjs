/** What every part of the world builder uses. */
/** PP each kind of work pays (docs/world-designs/story/story-worlds.md). */
export const PP = { talk: 4, fetch: 6, quiz: 8, game: 10, meeting: 12 };
export const EP = { talk: 3, fetch: 3, quiz: 4, game: 4, meeting: 4 };
export const DAYS = ["mon", "tue", "wed", "thu", "fri"];

/** A seeded shuffle, so a rebuild writes the same files. */
export function shuffle(list, seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const next = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const round = (n) => Math.round(n * 100) / 100;

/** The start of every JSON file: its format, name and id. */
export const fileHead =
  (world) =>
  (format, simplename, extra = {}) => ({
    format: `9to5-${format}`,
    version: 1,
    simplename,
    id: `${world}-${format}`,
    ...extra,
  });

/** `{ scenarios }` for what only some scenarios have, and nothing for what all share. */
export const onlyIn = (scenarios) => (scenarios ? { scenarios } : {});
