/**
 * record-server.mjs  —  Local recording companion server
 *
 * Run once on your laptop before hitting "Record Reel" or "Record All":
 *   node scripts/record-server.mjs
 *
 * Keep this terminal open while you record. Videos save wherever OBS is configured.
 */

import http from "http";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 4545;
const API_URL = process.env.API_URL ?? "https://api.openschools.space";

// showId → { status: 'recording' | 'done' | 'error', file?: string }
const recordings = new Map();

// Bulk recording state
let bulkState = null; // null | { total, done, failed, queue, current }

async function recordShow(showId) {
  return new Promise((resolve) => {
    recordings.set(String(showId), { status: "recording", file: null });

    const script = path.join(__dirname, "record-quiz.mjs");
    let output = "";
    const proc = spawn("node", [script, String(showId)], { stdio: ["ignore", "pipe", "pipe"] });
    proc.stdout.on("data", (d) => { output += d; process.stdout.write(d); });
    proc.stderr.on("data", (d) => { output += d; process.stderr.write(d); });
    proc.on("close", async (code) => {
      const match = output.match(/SAVED_TO:(.+)/);
      const filePath = match ? match[1].trim() : null;
      const status = code === 0 ? "done" : "error";
      recordings.set(String(showId), { status, file: filePath });

      // Rename to reel-N.mp4 and save video_path to DB if recording succeeded
      if (status === "done" && filePath) {
        let savedPath = filePath;
        try {
          const dir = path.dirname(filePath);
          const ext = path.extname(filePath);
          // Find highest existing reel-N number in the same directory
          const existing = fs.readdirSync(dir)
            .map((f) => f.match(/^reel-(\d+)\.(mp4|mkv|mov)$/i))
            .filter(Boolean)
            .map((m) => parseInt(m[1], 10));
          const nextN = existing.length > 0 ? Math.max(...existing) + 1 : 1;
          const reelName = `reel-${nextN}${ext}`;
          const reelPath = path.join(dir, reelName);
          fs.renameSync(filePath, reelPath);
          savedPath = reelPath;
          console.log(`[record-server] 🎬 Renamed → ${reelName}`);
        } catch (e) {
          console.error(`[record-server] ⚠️  Could not rename file: ${e.message}`);
        }
        try {
          await fetch(`${API_URL}/quiz/shows/${showId}/video-path`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ video_path: savedPath }),
          });
          console.log(`[record-server] ✅ Saved video_path for show ${showId}: ${savedPath}`);
        } catch (e) {
          console.error(`[record-server] ⚠️  Could not save video_path: ${e.message}`);
        }
      }

      resolve({ status, file: filePath });
    });
  });
}

async function runBulkQueue() {
  while (bulkState && bulkState.queue.length > 0) {
    const showId = bulkState.queue.shift();
    bulkState.current = showId;
    console.log(`\n[record-server] 🎬 Bulk: show ${showId} (${bulkState.done + bulkState.failed + 1}/${bulkState.total})`);
    const result = await recordShow(showId);
    if (result.status === "done") bulkState.done++;
    else bulkState.failed++;
  }
  if (bulkState) {
    bulkState.current = null;
    console.log(`\n[record-server] ✅ Bulk done — ${bulkState.done} succeeded, ${bulkState.failed} failed`);
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Content-Type", "application/json");

  if (req.method === "OPTIONS") { res.writeHead(200); res.end(); return; }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const parts = url.pathname.split("/").filter(Boolean);

  // GET /record/<showId>  — record a single show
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
    recordShow(showId);
    return;
  }

  // GET /record-selected?ids=1,2,3  — record specific shows sequentially
  if (parts[0] === "record-selected") {
    if (bulkState && bulkState.current !== null) {
      res.writeHead(409);
      res.end(JSON.stringify({ error: "Bulk recording already in progress", state: bulkState }));
      return;
    }
    const idsParam = url.searchParams.get("ids");
    if (!idsParam) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: "ids query param required (e.g. ?ids=1,2,3)" }));
      return;
    }
    const showIds = idsParam.split(",").map((id) => parseInt(id.trim(), 10)).filter((id) => !isNaN(id));
    if (showIds.length === 0) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: "No valid show IDs provided" }));
      return;
    }
    bulkState = { total: showIds.length, done: 0, failed: 0, queue: showIds, current: null };
    res.writeHead(200);
    res.end(JSON.stringify({ ok: true, queued: showIds.length, showIds }));
    runBulkQueue();
    return;
  }

  // GET /record-all  — record all unrecorded shows sequentially
  if (parts[0] === "record-all") {
    if (bulkState && bulkState.current !== null) {
      res.writeHead(409);
      res.end(JSON.stringify({ error: "Bulk recording already in progress", state: bulkState }));
      return;
    }
    try {
      const shows = await fetch(`${API_URL}/quiz/shows`).then((r) => r.json());
      const unrecorded = shows.filter((s) =>
        !s.video_path && recordings.get(String(s.id))?.status !== "recording"
      );
      if (unrecorded.length === 0) {
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, queued: 0, message: "All shows already recorded" }));
        return;
      }
      bulkState = { total: unrecorded.length, done: 0, failed: 0, queue: unrecorded.map((s) => s.id), current: null };
      res.writeHead(200);
      res.end(JSON.stringify({ ok: true, queued: unrecorded.length, showIds: unrecorded.map((s) => s.id) }));
      runBulkQueue();
    } catch (e) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: `Could not fetch shows: ${e.message}` }));
    }
    return;
  }

  // GET /status/all  — bulk progress
  if (parts[0] === "status" && parts[1] === "all") {
    res.writeHead(200);
    res.end(JSON.stringify(bulkState ?? { status: "idle" }));
    return;
  }

  // GET /status/<showId>  — single show status
  if (parts[0] === "status" && parts[1]) {
    res.writeHead(200);
    res.end(JSON.stringify(recordings.get(parts[1]) ?? { status: "idle" }));
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\n🎬  Quiz Recorder — http://localhost:${PORT}`);
  console.log(`    /record/<showId>         — record a single show`);
  console.log(`    /record-selected?ids=1,2 — record specific shows`);
  console.log(`    /record-all              — record all unrecorded shows`);
  console.log(`    /status/<showId>         — single show status`);
  console.log(`    /status/all              — bulk recording progress`);
  console.log(`    Keep this window open while recording.\n`);
});
