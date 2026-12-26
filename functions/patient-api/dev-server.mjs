// Local development server: exposes the Lambda handler over HTTP so the Vite frontend can call it.
//   $env:AWS_PROFILE = "pharmedu"; $env:AWS_REGION = "us-east-1"; node dev-server.mjs
// Uses YOUR AWS credentials, so it listens on 127.0.0.1 only and allows one browser origin.
// For local development only. Never deploy this file.
import http from "node:http";

process.env.APP_ORIGIN ??= "http://localhost:5173";
const { handler } = await import("./index.mjs");

const PORT = Number(process.env.PORT ?? 8787);
const MAX_BODY_BYTES = 100_000;

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  const url = new URL(req.url ?? "/", "http://localhost");

  if (req.method === "GET" && url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  let body = "";
  let tooLarge = false;
  req.on("data", (chunk) => {
    body += chunk;
    if (body.length > MAX_BODY_BYTES) {
      tooLarge = true;
      req.destroy();
    }
  });
  req.on("end", async () => {
    if (tooLarge) return;
    let result;
    try {
      result = await handler({
        requestContext: { http: { method: req.method } },
        rawPath: url.pathname,
        headers: {},
        body,
      });
    } catch (error) {
      console.error("Unhandled error:", error);
      result = { statusCode: 500, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "Internal error." }) };
    }
    res.writeHead(result.statusCode, result.headers);
    res.end(result.body);
    // Method, path and status only. Message text and headers are never logged.
    console.log(`${req.method} ${url.pathname} -> ${result.statusCode} (${Date.now() - started} ms)`);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Patient API (local) on http://localhost:${PORT}`);
  console.log(`Route:  POST /api/sessions/{sessionId}/messages   Origin allowed: ${process.env.APP_ORIGIN}`);
  console.log(`AWS profile: ${process.env.AWS_PROFILE ?? "(default chain)"}  Region: ${process.env.AWS_REGION ?? "us-east-1"}`);
});
