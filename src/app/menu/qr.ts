import qrcode from "qrcode-generator";

/** The project page shown on the main menu (human feedback 20). */
export const GITHUB_URL = "https://github.com/sei-szhang/9to5";

/**
 * The QR code of a text as rows of dark/light modules, made here in the browser (no web service).
 * Error correction level M; the smallest version that fits is chosen.
 */
export function qrModules(text: string): boolean[][] {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

/** An SVG path of the dark modules: one unit square per module, for a `viewBox` of the size + quiet zone. */
export function qrPath(modules: readonly (readonly boolean[])[], quiet = 4): string {
  const parts: string[] = [];
  modules.forEach((row, r) => {
    let c = 0;
    while (c < row.length) {
      if (!row[c]) {
        c += 1;
        continue;
      }
      const start = c;
      while (c < row.length && row[c]) c += 1;
      parts.push(
        `M${String(start + quiet)} ${String(r + quiet)}h${String(c - start)}v1h-${String(c - start)}z`,
      );
    }
  });
  return parts.join("");
}
