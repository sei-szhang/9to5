// One-time upgrade of a world folder to blueprint version 3 and the world files that go with it
// (SCR-1740, SCR-1741). Rewrites the files in place, so run it on a copy. The World Editor does
// the same from its "Upgrade a copy" button; both use src/workweek/upgrade.ts.
//
//   node tools/upgrade-world.mjs <world folder | blueprint.json> ...
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

/** Every JSON and `.world` file under `dir`, by path with `/` separators. */
function texts(dir) {
  return new Map(
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && /\.(json|world)$/i.test(e.name))
      .map((e) => join(e.parentPath, e.name))
      .map((path) => [relative(dir, path).split(sep).join("/"), readFileSync(path, "utf8")]),
  );
}

/** The names in the folder `path`; undefined when it is a file. */
function namesIn(path) {
  try {
    return readdirSync(path);
  } catch (error) {
    if (error.code === "ENOTDIR") return undefined;
    throw error;
  }
}

const server = await createServer({
  root: fileURLToPath(new URL("..", import.meta.url)),
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { upgradeWorldFiles, upgradeBlueprintText } = await server.ssrLoadModule(
    "/src/workweek/upgrade.ts",
  );
  for (const target of process.argv.slice(2)) {
    const names = namesIn(target);
    if (!names) {
      writeFileSync(target, upgradeBlueprintText(readFileSync(target, "utf8")));
    } else {
      const dir = resolve(target);
      const name = names.find((n) => n.endsWith(".world"));
      if (!name) {
        console.error(`${target}: no .world file`);
        process.exitCode = 1;
        continue;
      }
      const { changed, removed } = upgradeWorldFiles(name, texts(dir));
      for (const [path, text] of changed) writeFileSync(join(dir, path), text);
      for (const path of removed) rmSync(join(dir, path));
    }
    console.log(`upgraded ${target}`);
  }
} finally {
  await server.close();
}
