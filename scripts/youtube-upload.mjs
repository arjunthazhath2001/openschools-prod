/**
 * youtube-upload.mjs — Upload recorded reels to YouTube as scheduled Shorts.
 *
 * Usage:
 *   node scripts/youtube-upload.mjs --dir "C:\path\to\your\reels"
 *
 * It reads reel-1.mp4, reel-2.mp4 … from the given directory,
 * fetches show metadata (title, hook, niche) from the API,
 * and uploads each video with a scheduled publish time:
 *
 *   Video 1  → Today        7:30 PM IST
 *   Video 2  → Tomorrow    11:00 AM IST
 *   Video 3  → Tomorrow     3:00 PM IST
 *   Video 4  → Tomorrow     6:30 PM IST
 *   Video 5  → Day after   11:00 AM IST
 *   … 3 per day from tomorrow onwards
 *
 * Prerequisites:
 *   1. Run youtube-auth.mjs once to create youtube-tokens.json
 *   2. pnpm add googleapis  (or npm install googleapis)
 */

import { google } from "googleapis";
import { createReadStream, statSync, existsSync, readdirSync, readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname  = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_FILE = path.join(__dirname, "youtube-tokens.json");
const API_URL    = process.env.API_URL ?? "https://api.openschools.space";

const CLIENT_ID     = "642408374250-j7vng0rrb40p6s9c861v5de86hf2a9h6.apps.googleusercontent.com";
const CLIENT_SECRET = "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";

// ── IST schedule helpers ───────────────────────────────────────────────────
const IST_MS = (5 * 60 + 30) * 60 * 1000; // UTC+5:30

function istToUtc(dayOffset, hour, minute) {
  // Get today's date as seen in IST
  const nowUtc = Date.now();
  const todayIst = new Date(nowUtc + IST_MS);
  // Build target date in IST
  const target = new Date(Date.UTC(
    todayIst.getUTCFullYear(),
    todayIst.getUTCMonth(),
    todayIst.getUTCDate() + dayOffset,
    hour,
    minute,
    0, 0
  ));
  // target is currently expressed as UTC but represents IST time — subtract offset
  return new Date(target.getTime() - IST_MS);
}

function buildSchedule(count) {
  const slots = [];

  // Video 1: today 7:30 PM IST
  slots.push(istToUtc(0, 19, 30));

  // From tomorrow: 11 AM, 3 PM, 6:30 PM IST
  const daily = [
    { h: 11, m: 0  },
    { h: 15, m: 0  },
    { h: 18, m: 30 },
  ];

  let day = 1;
  while (slots.length < count) {
    for (const { h, m } of daily) {
      if (slots.length >= count) break;
      slots.push(istToUtc(day, h, m));
    }
    day++;
  }
  return slots;
}

// ── Main ───────────────────────────────────────────────────────────────────
const dirArg = process.argv.find((a, i) => process.argv[i - 1] === "--dir") ?? process.argv[2];

if (!dirArg) {
  console.error("Usage: node scripts/youtube-upload.mjs --dir <path-to-reels-folder>");
  process.exit(1);
}

if (!existsSync(TOKEN_FILE)) {
  console.error("❌ youtube-tokens.json not found. Run: node scripts/youtube-auth.mjs first.");
  process.exit(1);
}

// Find reel-N.mp4 files first; fall back to any mp4/mkv/mov sorted by name (OBS timestamp names)
const allFiles = readdirSync(dirArg).filter((f) => /\.(mp4|mkv|mov)$/i.test(f));
const reelFiles = allFiles.filter((f) => /^reel-\d+\.(mp4|mkv|mov)$/i.test(f));

const files = (reelFiles.length > 0
  ? reelFiles.sort((a, b) => {
      const na = parseInt(a.match(/\d+/)[0], 10);
      const nb = parseInt(b.match(/\d+/)[0], 10);
      return na - nb;
    })
  : allFiles.sort() // OBS timestamp names sort chronologically
).map((f) => path.join(dirArg, f));

if (files.length === 0) {
  console.error(`❌ No video files found in: ${dirArg}`);
  process.exit(1);
}

console.log(`\n📂 Found ${files.length} reel file(s) in ${dirArg}`);

// Fetch show metadata from API (sorted by month_group, then id)
let shows = [];
try {
  const res = await fetch(`${API_URL}/quiz/shows`);
  const all = await res.json();
  shows = all.sort((a, b) =>
    a.month_group !== b.month_group ? a.month_group - b.month_group : a.id - b.id
  );
  console.log(`📡 Fetched ${shows.length} shows from API`);
} catch (e) {
  console.warn(`⚠️  Could not fetch shows from API (${e.message}) — titles will be generic`);
}

// Build schedule
const schedule = buildSchedule(files.length);

// Auth
const tokens = JSON.parse(readFileSync(TOKEN_FILE, "utf8"));
const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET);
oauth2Client.setCredentials(tokens);

// Auto-refresh tokens and save updated tokens
oauth2Client.on("tokens", (newTokens) => {
  const merged = { ...tokens, ...newTokens };
  writeFileSync(TOKEN_FILE, JSON.stringify(merged, null, 2));
});

const youtube = google.youtube({ version: "v3", auth: oauth2Client });

// ── Upload loop ────────────────────────────────────────────────────────────
console.log(`\n🚀 Starting upload of ${files.length} video(s)...\n`);

for (let i = 0; i < files.length; i++) {
  const file      = files[i];
  const show      = shows[i];
  const publishAt = schedule[i];
  const fileSize  = statSync(file).size;

  const title = show?.hook
    ? `${show.hook} 🤔 Comment your score!`
    : show?.title
    ? `${show.title} Comment your score!`
    : `Quiz Show ${i + 1} Comment your score!`;

  const niche = show?.niche ?? "Quiz";
  const nicheTag = niche.replace(/\s+/g, "");

  const description = `Practice, score 100% in your exams using openschools.space platform. An AI-predicted question bank for CBSE, ICSE, IB, IGCSE, JEE, NEET, CAT, SAT, and university students.\n\n#Shorts #Quiz #${nicheTag}`;

  console.log(`[${i + 1}/${files.length}] Uploading: ${path.basename(file)}`);
  console.log(`         Title     : ${title}`);
  console.log(`         Scheduled : ${publishAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST`);

  try {
    const res = await youtube.videos.insert({
      part: ["snippet", "status"],
      requestBody: {
        snippet: {
          title,
          description,
          tags: ["Shorts", "Quiz", "Trivia", niche, "GK", "OpenSchools"],
          categoryId: "27", // Education
          defaultLanguage: "en",
        },
        status: {
          privacyStatus: "private",
          publishAt: publishAt.toISOString(),
          selfDeclaredMadeForKids: false,
        },
      },
      media: {
        mimeType: "video/mp4",
        body: createReadStream(file),
      },
    }, {
      onUploadProgress: (evt) => {
        const pct = Math.round((evt.bytesRead / fileSize) * 100);
        process.stdout.write(`\r         Progress  : ${pct}%   `);
      },
    });

    const videoId = res.data.id;
    console.log(`\n         ✅ Done → https://youtube.com/shorts/${videoId}\n`);
  } catch (e) {
    console.error(`\n         ❌ Failed: ${e.message}\n`);
  }
}

console.log("🎉 All uploads complete. Check YouTube Studio to confirm scheduling.");
