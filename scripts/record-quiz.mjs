/**
 * record-quiz.mjs
 * Records a quiz autoplay reel as 1080×1920 MP4 with full audio.
 *
 * Audio capture uses Windows DirectShow "Stereo Mix" (loopback).
 * Enable it once:
 *   1. Right-click speaker icon in taskbar → "More sound settings"
 *   2. Click the "Recording" tab
 *   3. Right-click anywhere → "Show Disabled Devices"
 *   4. Right-click "Stereo Mix" → "Enable"  ← done, never need to repeat
 *
 * Usage:
 *   node scripts/record-quiz.mjs <showId>
 */

import { chromium } from "playwright";
import { spawn, spawnSync } from "child_process";
import path from "path";
import os from "os";
import fs from "fs";

const SHOW_ID    = process.argv[2] ?? "1";
const QUIZ_URL   = `https://openschools.space/quiz/${SHOW_ID}/autoplay?autostart=1`;
const OUTPUT_DIR = path.join(os.homedir(), "Desktop", "quiz-reels");
const TEMP_DIR   = path.join(OUTPUT_DIR, ".tmp");

// ─── find the Stereo Mix device name ─────────────────────────────────────────

function findStereoMixDevice() {
  // ffmpeg -list_devices always exits with code 1, output is on stderr
  const result = spawnSync(
    "ffmpeg",
    ["-list_devices", "true", "-f", "dshow", "-i", "dummy"],
    { encoding: "utf8", maxBuffer: 1024 * 1024 }
  );
  const output = (result.stderr ?? "") + (result.stdout ?? "");

  // Debug: print all quoted strings found so user can see what ffmpeg lists
  const allQuoted = [];
  for (const line of output.split("\n")) {
    const m = line.match(/"([^"]+)"/);
    if (m) allQuoted.push(m[1]);
  }
  console.log(`🔍  ffmpeg device strings: ${JSON.stringify(allQuoted)}`);

  // Pass 1: scan ALL lines for any name matching loopback patterns (no section gating)
  for (const line of output.split("\n")) {
    const m = line.match(/"([^"]+)"/);
    if (!m) continue;
    if (/stereo mix|wave out mix|loopback/i.test(m[1])) return m[1];
  }

  // Pass 2: first audio device that isn't a microphone (fallback)
  let inAudio = false;
  for (const line of output.split("\n")) {
    if (line.includes("DirectShow audio devices")) { inAudio = true; continue; }
    if (line.includes("DirectShow video devices")) inAudio = false;
    if (!inAudio) continue;
    const m = line.match(/"([^"]+)"/);
    if (!m) continue;
    if (!/microphone|mic\b/i.test(m[1])) return m[1];
  }

  return null;
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { stdio: "inherit" });
    proc.on("error", (err) => reject(new Error(`Cannot run ffmpeg: ${err.message}`)));
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
}

function stopProcess(proc) {
  return new Promise((resolve) => {
    if (!proc) { resolve(); return; }
    const timeout = setTimeout(() => { proc.kill(); resolve(); }, 8000);
    proc.on("close", () => { clearTimeout(timeout); resolve(); });
    try { proc.stdin.write("q"); proc.stdin.end(); } catch { proc.kill(); }
  });
}

// ─── main ─────────────────────────────────────────────────────────────────────

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(TEMP_DIR,   { recursive: true });

  const timestamp  = Date.now();
  const outputFile = path.join(OUTPUT_DIR, `quiz-show-${SHOW_ID}-${timestamp}.mp4`);
  const tempAudio  = path.join(TEMP_DIR,   `audio-${timestamp}.wav`);

  console.log(`\n📹  Show ${SHOW_ID}  →  quiz-show-${SHOW_ID}-${timestamp}.mp4`);
  console.log(`    Folder: ${OUTPUT_DIR}\n`);

  // 1. Find Stereo Mix device
  const stereoMix = findStereoMixDevice();
  if (!stereoMix) {
    console.error("❌  Stereo Mix not found.\n");
    console.error("   Enable it in Windows:");
    console.error("   1. Right-click speaker icon → More sound settings");
    console.error("   2. Recording tab → right-click empty area → Show Disabled Devices");
    console.error("   3. Right-click 'Stereo Mix' → Enable\n");
    process.exit(1);
  }
  console.log(`🎙  Audio device: "${stereoMix}"`);

  // 2. Start audio capture (dshow Stereo Mix)
  const audioProc = spawn("ffmpeg", [
    "-y",
    "-f", "dshow",
    "-i", `audio=${stereoMix}`,
    "-ar", "44100",
    "-c:a", "pcm_s16le",
    tempAudio,
  ], { stdio: ["pipe", "inherit", "inherit"] });

  audioProc.on("error", (err) => {
    console.error("Audio capture error:", err.message);
  });

  const audioStart = Date.now();

  // Give dshow ~800ms to start capturing before the browser opens
  await new Promise((r) => setTimeout(r, 800));

  // 3. Start Playwright (viewport video only — clean, no browser chrome)
  console.log("🎬  Starting video capture…\n");
  const browser = await chromium.launch({ headless: false });
  const context  = await browser.newContext({
    viewport:    { width: 480, height: 920 },
    recordVideo: { dir: TEMP_DIR, size: { width: 480, height: 920 } },
  });
  const videoStart = Date.now();

  const page = await context.newPage();
  await page.goto(QUIZ_URL);

  console.log("⏳  Quiz running…\n");
  await page.waitForSelector("text=That's a wrap", { timeout: 300_000 });
  console.log("\n✋  End detected — stopping…");

  // 4. Stop both recordings
  await Promise.all([stopProcess(audioProc), context.close()]);
  await browser.close();

  // 5. Find the WebM file Playwright saved
  const webmFiles = fs
    .readdirSync(TEMP_DIR)
    .filter((f) => f.endsWith(".webm"))
    .map((f) => ({ f, mt: fs.statSync(path.join(TEMP_DIR, f)).mtimeMs }))
    .sort((a, b) => b.mt - a.mt);

  if (!webmFiles.length) throw new Error("No video file found.");
  const videoWebm = path.join(TEMP_DIR, webmFiles[0].f);

  if (!fs.existsSync(tempAudio)) throw new Error("Audio file not created — check Stereo Mix is enabled.");

  // 6. Merge: trim audio by the measured startup offset, upscale to 1080×1920
  const audioDelay = ((videoStart - audioStart) / 1000).toFixed(3);
  console.log(`\n🎞  Merging (audio trim: ${audioDelay}s) → 1080×1920…`);

  await runFfmpeg([
    "-y",
    "-i",        videoWebm,
    "-ss",       audioDelay,
    "-i",        tempAudio,
    "-vf",       "scale=-2:1920:flags=lanczos,pad=1080:1920:(1080-iw)/2:0:black",
    "-c:v",      "libx264",
    "-preset",   "fast",
    "-pix_fmt",  "yuv420p",
    "-c:a",      "aac",
    "-b:a",      "192k",
    "-shortest",
    outputFile,
  ]);

  // 7. Cleanup
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });

  console.log(`\n🎬  Saved: ${outputFile}`);
  console.log(`SAVED_TO:${outputFile}\n`);
}

main().catch((err) => {
  console.error("\n❌ ", err.message);
  process.exit(1);
});
