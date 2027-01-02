// Prints how many runs it takes to network with everyone (tools/difficulty/network.ts).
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
  const { main } = await server.ssrLoadModule("/tools/difficulty/network.ts");
  main(process.argv.slice(2));
} finally {
  await server.close();
}
