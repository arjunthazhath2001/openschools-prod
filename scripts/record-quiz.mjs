/**
 * record-quiz.mjs
 * Records a quiz autoplay reel as MP4 with audio.
 *
 * One-time setup (run once):
 *   pnpm add -D playwright
 *   npx playwright install chromium
 *   winget install ffmpeg          ← or download from https://ffmpeg.org/download.html
 *
 * Usage:
 *   node scripts/record-quiz.mjs <showId>
 *   node scripts/record-quiz.mjs 1
 *
 * Output: ~/Desktop/quiz-reels/quiz-show-<id>-<timestamp>.mp4
 */

import { chromium } from "playwright";
import { spawn } from "child_process";
import path from "path";
import os from "os";
import fs from "fs";
import https from "https";
import http from "http";

const SHOW_ID = process.argv[2] ?? "1";
const WEB_URL = "https://openschools.space";
const QUIZ_URL = `${WEB_URL}/quiz/${SHOW_ID}/autoplay?autostart=1`;
const OUTPUT_DIR = path.join(os.homedir(), "Desktop", "quiz-reels");
const TEMP_DIR = path.join(OUTPUT_DIR, ".tmp");

// ─── helpers ──────────────────────────────────────────────────────────────────

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith("https") ? https : http;
    const file = fs.createWriteStream(dest);
    proto.get(url, (res) => {
      res.pipe(file);
      file.on("finish", () => { file.close(); resolve(); });
    }).on("error", reject);
  });
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { stdio: "inherit" });
    proc.on("error", (err) =>
      reject(new Error(
        `Cannot run ffmpeg: ${err.message}\n` +
        `Install it with:  winget install ffmpeg\n` +
        `(or download from https://ffmpeg.org/download.html)`
      ))
    );
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
}

// ─── main ─────────────────────────────────────────────────────────────────────

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(TEMP_DIR, { recursive: true });

  const timestamp = Date.now();
  const outputFile = path.join(OUTPUT_DIR, `quiz-show-${SHOW_ID}-${timestamp}.mp4`);
  const videoWebm  = path.join(TEMP_DIR,  `video-${timestamp}.webm`);

  console.log(`\n📹  Show ${SHOW_ID}  →  quiz-show-${SHOW_ID}-${timestamp}.mp4`);
  console.log(`    Folder: ${OUTPUT_DIR}\n`);

  // ── Launch browser ──────────────────────────────────────────────────────────
  const browser = await chromium.launch({ headless: false });

  // recordVideo captures the viewport (480×920) — no browser chrome, no DPI issues
  const context = await browser.newContext({
    viewport: { width: 480, height: 920 },
    recordVideo: { dir: TEMP_DIR, size: { width: 480, height: 920 } },
  });

  const videoStartAt = Date.now(); // aligns with the first recorded frame
  const audioEvents  = [];         // [{ url, relMs }]

  const page = await context.newPage();

  // Track every audio file the browser fetches → records when it starts playing
  page.on("response", (res) => {
    const url = res.url();
    if (url.includes(".mp3") || url.includes("/audio/quiz/")) {
      const relMs = Date.now() - videoStartAt;
      console.log(`  🔊  +${(relMs / 1000).toFixed(1)}s  ${url.split("/").pop()}`);
      audioEvents.push({ url, relMs });
    }
  });

  await page.goto(QUIZ_URL);
  console.log("⏳  Quiz running…\n");

  // Wait until the very moment "That's a wrap" text appears, then stop immediately
  await page.waitForSelector("text=That's a wrap", { timeout: 300_000 });
  console.log("\n✋  End detected — saving recording…");

  await context.close(); // finalises the WebM
  await browser.close();

  // ── Locate the WebM Playwright saved ───────────────────────────────────────
  const webmFiles = fs
    .readdirSync(TEMP_DIR)
    .filter((f) => f.endsWith(".webm"))
    .map((f) => ({ f, mt: fs.statSync(path.join(TEMP_DIR, f)).mtimeMs }))
    .sort((a, b) => b.mt - a.mt);

  if (!webmFiles.length) throw new Error("No WebM video file found in temp dir.");
  fs.renameSync(path.join(TEMP_DIR, webmFiles[0].f), videoWebm);

  // ── Compose MP4 ─────────────────────────────────────────────────────────────
  if (!audioEvents.length) {
    console.log("\n⚠️   No audio events captured — saving silent video.");
    await runFfmpeg(["-y", "-i", videoWebm, "-c:v", "copy", outputFile]);
  } else {
    console.log(`\n🎵  Composing ${audioEvents.length} audio track(s) into video…\n`);

    // Download each unique audio file once
    const localFile = {};
    for (const { url } of audioEvents) {
      if (localFile[url]) continue;
      const absUrl = url.startsWith("/") ? `${WEB_URL}${url}` : url;
      const ext    = path.extname(new URL(absUrl).pathname) || ".mp3";
      const dest   = path.join(TEMP_DIR, `audio-${Object.keys(localFile).length}-${timestamp}${ext}`);
      console.log(`  ↓  ${absUrl}`);
      await downloadFile(absUrl, dest);
      localFile[url] = dest;
    }

    // Build ffmpeg filter_complex: place each audio clip at its recorded offset
    // Input 0 = video, inputs 1..N = audio files
    const ffArgs    = ["-y", "-i", videoWebm];
    const filters   = [];
    const labels    = [];

    audioEvents.forEach(({ url, relMs }, i) => {
      ffArgs.push("-i", localFile[url]);
      filters.push(`[${i + 1}:a]adelay=${relMs}|${relMs}[a${i}]`);
      labels.push(`[a${i}]`);
    });

    filters.push(
      `${labels.join("")}amix=inputs=${labels.length}:normalize=0[aout]`
    );

    await runFfmpeg([
      ...ffArgs,
      "-filter_complex", filters.join(";"),
      "-map",    "0:v",
      "-map",    "[aout]",
      "-c:v",    "libx264",
      "-preset", "fast",
      "-pix_fmt","yuv420p",
      "-c:a",    "aac",
      "-b:a",    "192k",
      "-shortest",
      outputFile,
    ]);
  }

  // Cleanup temp
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });

  console.log(`\n🎬  Done!  →  ${outputFile}`);
  console.log(`SAVED_TO:${outputFile}\n`);
}

main().catch((err) => {
  console.error("\n❌ ", err.message);
  process.exit(1);
});
