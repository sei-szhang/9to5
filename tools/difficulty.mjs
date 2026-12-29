// Plays a world with auto play many times and prints where each day's time goes, and how often
// players of three skill levels pass (docs/engineering/simulated-playtesting.md).
//
//   npm run difficulty -- [world folder] [--seeds 20] [--players perfect,careless] [--patch f.json]
//     [--all] [--perks brisk-walk,thick-skin] [--scenario id]
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const server = await createServer({
  root: fileURLToPath(new URL("..", import.meta.url)),
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { main } = await server.ssrLoadModule("/tools/difficulty/measure.ts");
  main(process.argv.slice(2));
} finally {
  await server.close();
}
