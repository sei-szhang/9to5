// Makes the sizes of the logo from its one source, src/ui/brand/logo.svg (`npm run icons`), and
// copies the source into the test scenarios that show it on their computer desktop.
import { copyFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BRAND = join(ROOT, "src/ui/brand");
const SOURCE = join(BRAND, "logo.svg");
const SCENARIOS = ["full-scenario-test", "test-object-games"];

const svg = await readFile(SOURCE);
const render = (size) => sharp(svg, { density: (72 * size) / 64 }).resize(size, size);

// The tab icon for browsers without SVG icons.
await render(32).png().toFile(join(BRAND, "logo-32.png"));
// A phone's home screen rounds the corners itself, so this one is filled to its edges.
await render(180).flatten({ background: "#6E44A6" }).png().toFile(join(BRAND, "logo-180.png"));

for (const scenario of SCENARIOS)
  await copyFile(SOURCE, join(ROOT, "content/test", scenario, "lib/images/company-logo.svg"));
