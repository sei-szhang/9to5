// The signs, door pictures and keepsakes of Minigames 1, drawn here.
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const rect = (x, y, w, h, fill, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const line = (d, stroke, width) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const text = (x, y, size, fill, s) =>
  `<text x="${x}" y="${y}" font-family="monospace" font-size="${size}" font-weight="bold" text-anchor="middle" fill="${fill}">${s.replace(/&/g, "&amp;").replace(/'/g, "&apos;")}</text>`;

export const sign = (label, [dark, light]) =>
  svg(
    320,
    100,
    `${rect(0, 0, 320, 100, dark, 12)}<rect x="8" y="8" width="304" height="84" rx="8" fill="none" stroke="${light}" stroke-width="4"/>${text(160, 60, 26, light, label.toUpperCase())}`,
  );

/** A framed picture, 200 by 160, of what `body` draws in the path's colors. */
const art = (body) => (tone) => svg(200, 160, `${rect(0, 0, 200, 160, tone[0], 10)}${body(tone)}`);
const cells = (n, size, filled) =>
  art(([dark, light]) =>
    Array.from({ length: n * n }, (_, i) => {
      const [c, r] = [i % n, Math.floor(i / n)];
      const x = 100 - (n * size) / 2 + c * size;
      const y = 80 - (n * size) / 2 + r * size;
      return (
        rect(x + 2, y + 2, size - 4, size - 4, light, 3) +
        (filled(i)
          ? text(x + size / 2, y + size * 0.72, size * 0.6, dark, String(((i * 3) % n) + 1))
          : "")
      );
    }).join(""),
  );

export const ICONS = {
  "sudoku-4x4": cells(4, 32, (i) => i % 3 !== 1),
  "sudoku-6x6": cells(6, 23, (i) => i % 4 !== 2),
  "inbox-sort": art(
    ([, light]) =>
      `${rect(40, 40, 120, 80, light, 6)}${line("M44 46l56 40 56-40", "#c2452d", 6)}${dot(160, 42, 16, "#ffd23f")}`,
  ),
  "stapler-timing": art(
    ([, light]) =>
      `${rect(40, 110, 120, 16, light, 8)}${line("M48 96q52-50 108-22", "#e8483f", 22)}${line("M90 122h20", "#c9c9d6", 6)}`,
  ),
  "cable-connect": art(
    ([, light]) =>
      `${line("M40 40h50v80h70", "#ffd23f", 9)}${line("M40 120h24V70h96", "#3fd0c9", 9)}${[
        [40, 40],
        [160, 120],
        [40, 120],
        [160, 70],
      ]
        .map(([x, y]) => dot(x, y, 11, light))
        .join("")}`,
  ),
  "spreadsheet-sum": art(
    ([dark, light]) =>
      `${rect(36, 30, 128, 100, light, 6)}${line("M36 63h128M36 96h128M100 30v100", dark, 3)}${text(68, 55, 22, dark, "12")}${text(132, 88, 22, dark, "30")}${text(68, 121, 22, dark, "Σ")}`,
  ),
  "meeting-memory": art(([, light]) =>
    [
      [66, 56],
      [134, 56],
      [66, 108],
      [134, 108],
    ]
      .map(
        ([x, y], i) =>
          rect(x - 28, y - 22, 56, 44, light, 6) +
          (i % 3 === 0
            ? dot(x, y - 5, 9, "#8d5524") + rect(x - 13, y + 5, 26, 12, "#4C78B8", 5)
            : text(x, y + 8, 24, "#8a6f9e", "?")),
      )
      .join(""),
  ),
  "copier-jam": art(
    ([, light]) =>
      `${rect(46, 70, 108, 60, light, 8)}${rect(70, 30, 60, 46, "#ffffff", 3)}${line("M78 44h44M78 56h30", "#8a8f99", 5)}${dot(136, 88, 7, "#e8483f")}${rect(60, 104, 80, 10, "#555b66", 3)}`,
  ),
  "coffee-run": art(
    ([, light]) =>
      `${rect(60, 66, 64, 62, light, 10)}${line("M126 78q30 2 22 24q-6 12-24 8", light, 10)}${line("M76 52q-10-12 2-24M100 52q-10-12 2-24", "#c9c9d6", 6)}`,
  ),
  "spot-the-typo": art(
    ([, light]) =>
      `${rect(50, 26, 100, 112, light, 6)}${line("M64 48h70M64 68h56M64 108h70M64 128h40", "#8a8f99", 6)}${line("M64 88l10-6 10 6 10-6 10 6 10-6 10 6", "#e8483f", 5)}`,
  ),
  "calendar-tetris": art(([, light]) => {
    const block = (x, y, w, h, c) => rect(x + 1, y + 1, w - 2, h - 2, c, 3);
    return `${rect(46, 28, 108, 108, light, 6)}${block(52, 110, 48, 20, "#3fd0c9")}${block(100, 90, 24, 40, "#e8483f")}${block(124, 110, 24, 20, "#ffd23f")}${block(76, 46, 48, 20, "#7A4FA3")}`;
  }),
  gauntlet: art(
    ([, light]) =>
      `${line("M100 26l18 40 44 4-33 29 10 43-39-23-39 23 10-43-33-29 44-4z", "#ffd23f", 8)}${dot(100, 88, 10, light)}`,
  ),
};

/** Twelve plain keepsakes, told apart by shape and color. */
export const keepsake = (i, [dark, light]) => {
  const shapes = [
    line("M24 76l44-44 8 8-44 44-12 4z", dark, 8),
    `${rect(20, 28, 60, 46, dark, 4)}${dot(50, 51, 12, "#ffd23f")}`,
    line("M18 68q34-40 66-20M20 76h62", "#c2452d", 10),
    line("M22 50q14-34 30 0t26 0q-8 34-28 10t-28-10", dark, 8),
    `${rect(18, 24, 64, 54, "#b8862b", 6)}${[36, 51, 66].map((y) => line(`M22 ${y}h56`, light, 4) + dot(34, y, 6, dark) + dot(52, y, 6, dark)).join("")}`,
    `${rect(28, 18, 44, 66, "#ffffff", 3)}${line("M36 34h28M36 48h28M36 62h18", "#8a8f99", 5)}`,
    `${rect(28, 36, 36, 42, dark, 6)}${line("M66 44q18 2 12 16q-4 8-12 6", dark, 7)}${line("M40 28q-6-8 2-14", "#8a8f99", 4)}`,
    `${line("M26 76l42-42", "#e8483f", 12)}${line("M22 82l6-8", dark, 8)}`,
    `${rect(20, 30, 60, 42, "#ffffff", 6)}${rect(20, 30, 60, 12, dark, 6)}${line("M34 58h32", "#8a8f99", 5)}`,
    line("M24 76l44-44 8 8-44 44-12 4z", "#d9a520", 8),
    `${rect(22, 26, 56, 54, "#ffffff", 6)}${rect(22, 26, 56, 14, "#e8483f", 6)}`,
    `${rect(30, 30, 34, 46, "#d9a520", 6)}${line("M66 40q18 2 12 18q-4 8-12 6", "#d9a520", 7)}${line("M47 40l4 9 10 1-7 7 2 9-9-5-9 5 2-9-7-7 10-1z", "#ffffff", 2)}`,
  ];
  return svg(100, 100, `${dot(50, 50, 48, light)}${shapes[i % shapes.length]}`);
};
