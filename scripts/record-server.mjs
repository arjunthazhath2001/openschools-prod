/**
 * record-server.mjs  —  Local recording companion server
 *
 * Run once on your laptop before hitting "Record Reel" in the host panel:
 *   node scripts/record-server.mjs
 *
 * Keep this terminal open while you record. Videos save to ~/Desktop/quiz-reels/
 */

import http from "http";
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 4545;

// showId → { status: 'recording' | 'done' | 'error', file?: string }
const recordings = new Map();

const server = http.createServer((req, res) => {
  // Allow calls from openschools.space (Chrome already trusts localhost from HTTPS)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") { res.writeHead(200); res.end(); return; }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const parts = url.pathname.split("/").filter(Boolean); // ['record','1'] or ['status','1']

  // GET /record/<showId>  — start recording
  if (parts[0] === "record" && parts[1]) {
    const showId = parts[1];

    if (recordings.get(showId)?.status === "recording") {
      res.writeHead(409);
      res.end(JSON.stringify({ error: "Already recording this show" }));
      return;
    }

    recordings.set(showId, { status: "recording", file: null });
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, status: "recording" }));

    // Launch record-quiz.mjs in the background
    const script = path.join(__dirname, "record-quiz.mjs");
    let output = "";
    const proc = spawn("node", [script, showId], { stdio: ["ignore", "pipe", "pipe"] });
    proc.stdout.on("data", (d) => { output += d; process.stdout.write(d); });
    proc.stderr.on("data", (d) => { output += d; process.stderr.write(d); });
    proc.on("close", (code) => {
      // record-quiz.mjs prints "SAVED_TO:<path>" on success
      const match = output.match(/SAVED_TO:(.+)/);
      recordings.set(showId, {
        status: code === 0 ? "done" : "error",
        file: match ? match[1].trim() : null,
      });
    });
    return;
  }

  // GET /status/<showId>  — poll recording status
  if (parts[0] === "status" && parts[1]) {
    const showId = parts[1];
    res.writeHead(200);
    res.end(JSON.stringify(recordings.get(showId) ?? { status: "idle" }));
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\n🎬  Quiz Recorder — http://localhost:${PORT}`);
  console.log(`    Keep this window open while recording.\n`);
});
