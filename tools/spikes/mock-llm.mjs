// Minimal OpenAI-compatible mock for spike SP-3. Optionally sends CORS headers.
import { createServer } from "node:http";

/** Starts a mock endpoint; resolves with { url, close, requests }. */
export function startMockLlm({ host = "127.0.0.1", cors = true, apiKey = "sk-spike" } = {}) {
  const requests = [];
  const server = createServer((req, res) => {
    requests.push({ method: req.method, url: req.url, origin: req.headers.origin ?? null });
    if (cors) {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Headers", "authorization, content-type, accept");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      // Chrome Private/Local Network Access preflight opt-in.
      res.setHeader("Access-Control-Allow-Private-Network", "true");
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204).end();
      return;
    }
    if (req.headers.authorization !== `Bearer ${apiKey}`) {
      res.writeHead(401, { "content-type": "application/json" }).end('{"error":"bad key"}');
      return;
    }
    if (req.url?.endsWith("/models")) {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ data: [{ id: "spike-model" }, { id: "other-model" }] }));
      return;
    }
    res.writeHead(404).end();
  });
  return new Promise((resolve) => {
    server.listen(0, host, () => {
      const { port } = server.address();
      resolve({
        url: `http://${host}:${port}/api`,
        requests,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}
