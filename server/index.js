import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SimulationEngine } from "./simulation/engine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const clientDir = path.join(rootDir, "client");
const port = Number(process.env.PORT ?? 4173);
const engine = new SimulationEngine();
const clients = new Set();

const mimeTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"]
]);

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (url.pathname === "/api/state" && request.method === "GET") {
      return sendJson(response, engine.snapshot());
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      return sendJson(response, {
        ok: true,
        service: "gridguard-metaverse-crisis-lab",
        uptimeSeconds: Math.round(process.uptime()),
        tick: engine.snapshot().tick
      });
    }

    if (url.pathname === "/api/action" && request.method === "POST") {
      const body = await readJson(request);
      return sendJson(response, engine.applyAction(body));
    }

    if (url.pathname === "/api/scenario" && request.method === "POST") {
      const body = await readJson(request);
      const event = engine.triggerScenario(body.id);
      return sendJson(response, { ok: true, event, state: engine.snapshot() });
    }

    if (url.pathname === "/api/demo" && request.method === "POST") {
      const body = await readJson(request);
      engine.setDemoMode(body.enabled);
      return sendJson(response, { ok: true, demoRunning: engine.demoRunning });
    }

    if (url.pathname === "/api/stream" && request.method === "GET") {
      response.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*"
      });
      response.write(`event: snapshot\ndata: ${JSON.stringify(engine.snapshot())}\n\n`);
      clients.add(response);
      request.on("close", () => clients.delete(response));
      return;
    }

    return serveStatic(url.pathname, response);
  } catch (error) {
    sendJson(response, { error: error.message }, 500);
  }
});

engine.on("snapshot", (snapshot) => {
  const payload = `event: snapshot\ndata: ${JSON.stringify(snapshot)}\n\n`;
  for (const client of clients) {
    client.write(payload);
  }
});

engine.start();
server.listen(port, () => {
  console.log(`Smart Grid Crisis Simulator running at http://localhost:${port}`);
});

async function serveStatic(urlPath, response) {
  const safePath = urlPath === "/" ? "/index.html" : urlPath;
  const filePath = path.normalize(path.join(clientDir, safePath));
  if (!filePath.startsWith(clientDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    const file = await readFile(filePath);
    const contentType = mimeTypes.get(path.extname(filePath)) ?? "application/octet-stream";
    response.writeHead(200, { "Content-Type": contentType });
    response.end(file);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}

function sendJson(response, payload, status = 200) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*"
  });
  response.end(JSON.stringify(payload));
}

async function readJson(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf-8"));
}
