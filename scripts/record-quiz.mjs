/**
 * record-quiz.mjs
 * Records a quiz autoplay reel as MP4 with full audio.
 *
 * How it works:
 *   - Playwright recordVideo  → perfect 480×920 viewport capture (no browser chrome)
 *   - ffmpeg WASAPI loopback  → captures ALL system audio (TTS, timer, chime, everything)
 *   - Both run simultaneously, then merged with a measured sync offset
 *
 * One-time setup:
 *   pnpm add -D playwright && pnpm exec playwright install chromium
 *   winget install ffmpeg   (open a NEW terminal after installing)
 *
 * Usage:
 *   node scripts/record-quiz.mjs <showId>
 */

import { chromium } from "playwright";
import { spawn } from "child_process";
import path from "path";
import os from "os";
import fs from "fs";

const SHOW_ID   = process.argv[2] ?? "1";
const QUIZ_URL  = `https://openschools.space/quiz/${SHOW_ID}/autoplay?autostart=1`;
const OUTPUT_DIR = path.join(os.homedir(), "Desktop", "quiz-reels");
const TEMP_DIR   = path.join(OUTPUT_DIR, ".tmp");

// ─── helpers ──────────────────────────────────────────────────────────────────

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { stdio: "inherit" });
    proc.on("error", (err) =>
      reject(new Error(
        `Cannot run ffmpeg: ${err.message}\n` +
        `Make sure ffmpeg is installed (winget install ffmpeg) and\n` +
        `you opened a NEW terminal after installing.`
      ))
    );
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
}

function startFfmpegAudio(dest) {
  // WASAPI loopback — captures all system audio output on Windows 10/11
  // No extra software needed (no VB-Cable, no Stereo Mix)
  const proc = spawn("ffmpeg", [
    "-y",
    "-f", "wasapi", "-loopback", "-i", "",
    "-ar", "44100",
    "-c:a", "pcm_s16le",
    dest,
  ], { stdio: ["pipe", "inherit", "inherit"] });

  proc.on("error", (err) => {
    console.error("\n❌  Audio capture failed:", err.message);
    console.error("   If WASAPI loopback fails, enable 'Stereo Mix' in Windows Sound settings.\n");
  });

  return proc;
}

function stopProcess(proc) {
  return new Promise((resolve) => {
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

  // 1. Start audio capture first (WASAPI loopback)
  console.log("🎙  Starting audio capture (WASAPI loopback)…");
  const audioProc = startFfmpegAudio(tempAudio);
  const audioStart = Date.now();

  // Give ffmpeg ~600ms to initialise its capture stream before the browser opens
  await new Promise((r) => setTimeout(r, 600));

  // 2. Start Playwright video capture
  console.log("🎬  Starting video capture…\n");
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 480, height: 920 },
    recordVideo: { dir: TEMP_DIR, size: { width: 480, height: 920 } },
  });
  const videoStart = Date.now();

  const page = await context.newPage();
  await page.goto(QUIZ_URL);

  console.log("⏳  Quiz running…\n");

  // 3. Wait for "That's a wrap" — stop recording before that screen appears
  await page.waitForSelector("text=That's a wrap", { timeout: 300_000 });
  console.log("\n✋  End detected — stopping…");

  // 4. Stop both recordings
  await Promise.all([
    stopProcess(audioProc),
    context.close(),   // finalises the WebM
  ]);
  await browser.close();

  // 5. Find the WebM Playwright saved
  const webmFiles = fs
    .readdirSync(TEMP_DIR)
    .filter((f) => f.endsWith(".webm"))
    .map((f) => ({ f, mt: fs.statSync(path.join(TEMP_DIR, f)).mtimeMs }))
    .sort((a, b) => b.mt - a.mt);

  if (!webmFiles.length) throw new Error("No video file found in temp dir.");
  const videoWebm = path.join(TEMP_DIR, webmFiles[0].f);

  // 6. Merge: audio started (audioDelay) seconds before video — trim that from audio
  const audioDelay = ((videoStart - audioStart) / 1000).toFixed(3);
  console.log(`\n🎞  Merging (audio offset: ${audioDelay}s)…`);

  // Scale 480×920 → 1080×1920 (fit height, pad sides — no distortion)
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
