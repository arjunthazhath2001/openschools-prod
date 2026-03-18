/**
 * record-quiz.mjs
 * Records a quiz autoplay reel as 1080×1920 MP4 with full audio.
 *
 * Audio is captured INSIDE the browser via Web Audio API + MediaRecorder —
 * no Stereo Mix, no system audio devices, no extra software needed.
 *
 * Usage:
 *   node scripts/record-quiz.mjs <showId>
 */

import { chromium } from "playwright";
import { spawn } from "child_process";
import path from "path";
import os from "os";
import fs from "fs";

const SHOW_ID    = process.argv[2] ?? "1";
const QUIZ_URL   = `https://openschools.space/quiz/${SHOW_ID}/autoplay?autostart=1`;
const OUTPUT_DIR = path.join(os.homedir(), "Desktop", "quiz-reels");
const TEMP_DIR   = path.join(OUTPUT_DIR, ".tmp");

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

// ─── audio capture harness (injected before any page script runs) ─────────────
//
// Strategy:
//   • Create one shared AudioContext (master).
//   • Patch window.Audio so every <audio> element is routed through it.
//   • Patch window.AudioContext so chime oscillators land on the same context.
//   • Run MediaRecorder on masterDest.stream to record everything.
//   • Expose __startAudioRecording() / __stopAudioRecording() for Playwright.

const AUDIO_HARNESS = `
(function () {
  const RealAudioContext = window.AudioContext || window.webkitAudioContext;
  const master     = new RealAudioContext();
  const masterDest = master.createMediaStreamDestination();
  const masterOut  = master.createGain();
  masterOut.connect(masterDest);
  masterOut.connect(master.destination); // keep speakers working

  // ── Patch new Audio() ──────────────────────────────────────────────────────
  const RealAudio = window.Audio;
  const wired = new WeakSet();

  function wireElement(el) {
    if (wired.has(el)) return;
    wired.add(el);
    try {
      const node = master.createMediaElementSource(el);
      node.connect(masterOut);
    } catch (e) {
      console.warn('[recorder] wire failed:', e.message);
    }
  }

  window.Audio = function (src) {
    const el = new RealAudio();
    el.crossOrigin = 'anonymous'; // must be before .src for CORS
    if (src !== undefined) el.src = src;
    const origPlay = el.play.bind(el);
    el.play = function () { wireElement(el); return origPlay(); };
    return el;
  };
  Object.setPrototypeOf(window.Audio, RealAudio);
  window.Audio.prototype = RealAudio.prototype;

  // ── Patch AudioContext (used by playChime() oscillators) ───────────────────
  window.AudioContext = window.webkitAudioContext = function () {
    return new Proxy(master, {
      get(t, prop) {
        if (prop === 'destination') return masterOut;
        if (prop === 'close')       return () => Promise.resolve();
        if (prop === 'suspend')     return () => Promise.resolve();
        if (prop === 'resume')      return () => master.resume();
        const v = Reflect.get(t, prop, t);
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
  };

  // ── MediaRecorder ──────────────────────────────────────────────────────────
  const chunks = [];
  let recorder = null;

  window.__startAudioRecording = function () {
    master.resume();
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus' : 'audio/webm';
    recorder = new MediaRecorder(masterDest.stream, { mimeType: mime });
    recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.start(200); // flush every 200 ms
    console.log('[recorder] started —', mime);
  };

  window.__stopAudioRecording = function () {
    return new Promise(resolve => {
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: recorder.mimeType });
        const ab   = await blob.arrayBuffer();
        const u8   = new Uint8Array(ab);
        // base64 without spread (avoids call-stack overflow for large buffers)
        let bin = '';
        for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
        resolve(btoa(bin));
      };
      recorder.stop();
    });
  };
})();
`;

// ─── main ─────────────────────────────────────────────────────────────────────

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(TEMP_DIR,   { recursive: true });

  const timestamp  = Date.now();
  const outputFile = path.join(OUTPUT_DIR, `quiz-show-${SHOW_ID}-${timestamp}.mp4`);
  const tempAudio  = path.join(TEMP_DIR,   `audio-${timestamp}.webm`);

  console.log(`\n📹  Show ${SHOW_ID}  →  quiz-show-${SHOW_ID}-${timestamp}.mp4`);
  console.log(`    Folder: ${OUTPUT_DIR}\n`);

  // 1. Launch browser with viewport video recording
  const browser = await chromium.launch({ headless: false });
  const context  = await browser.newContext({
    viewport:    { width: 480, height: 920 },
    recordVideo: { dir: TEMP_DIR, size: { width: 480, height: 920 } },
  });

  // 2. Inject audio harness before any page script runs
  await context.addInitScript(AUDIO_HARNESS);

  const page = await context.newPage();

  // 3. Intercept audio responses to inject CORS headers
  //    (createMediaElementSource needs crossOrigin + CORS headers on the server)
  await page.route("**/*.{mp3,wav,ogg,opus,m4a,aac}", async (route) => {
    try {
      const response = await route.fetch();
      await route.fulfill({
        response,
        headers: { ...response.headers(), "access-control-allow-origin": "*" },
      });
    } catch {
      await route.continue();
    }
  });

  // 4. Navigate and immediately start the in-browser audio recorder
  console.log("🌐  Loading quiz…");
  await page.goto(QUIZ_URL);
  await page.evaluate(() => window.__startAudioRecording());
  console.log("⏳  Quiz running…\n");

  // 5. Wait for the end screen
  await page.waitForSelector("text=That's a wrap", { timeout: 300_000 });
  console.log("\n✋  End detected — saving audio…");

  // 6. Stop audio recorder and retrieve the blob as base64
  const audioB64 = await page.evaluate(() => window.__stopAudioRecording());
  const audioBuf = Buffer.from(audioB64, "base64");
  fs.writeFileSync(tempAudio, audioBuf);
  console.log(`🎙  Audio: ${(audioBuf.length / 1024).toFixed(0)} KB`);

  // 7. Stop video recording
  await context.close();
  await browser.close();

  // 8. Find Playwright's video WebM (UUID-named, not our audio file)
  const webmFiles = fs
    .readdirSync(TEMP_DIR)
    .filter((f) => f.endsWith(".webm") && !f.startsWith("audio-"))
    .map((f) => ({ f, mt: fs.statSync(path.join(TEMP_DIR, f)).mtimeMs }))
    .sort((a, b) => b.mt - a.mt);

  if (!webmFiles.length) throw new Error("No video file found.");
  const videoWebm = path.join(TEMP_DIR, webmFiles[0].f);

  // 9. Merge video + in-browser audio → 1080×1920 MP4
  console.log(`\n🎞  Merging → 1080×1920…`);
  await runFfmpeg([
    "-y",
    "-i",       videoWebm,
    "-i",       tempAudio,
    "-vf",      "scale=-2:1920:flags=lanczos,pad=1080:1920:(1080-iw)/2:0:black",
    "-c:v",     "libx264",
    "-preset",  "fast",
    "-pix_fmt", "yuv420p",
    "-c:a",     "aac",
    "-b:a",     "192k",
    "-shortest",
    outputFile,
  ]);

  // 10. Cleanup
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });

  console.log(`\n🎬  Saved: ${outputFile}`);
  console.log(`SAVED_TO:${outputFile}\n`);
}

main().catch((err) => {
  console.error("\n❌ ", err.message);
  process.exit(1);
});
