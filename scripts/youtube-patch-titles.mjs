/**
 * youtube-patch-titles.mjs — Append "Comment your score!" to all scheduled Shorts.
 *
 * Usage:
 *   node scripts/youtube-patch-titles.mjs
 */

import { google } from "googleapis";
import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname  = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_FILE = path.join(__dirname, "youtube-tokens.json");

const CLIENT_ID     = "642408374250-j7vng0rrb40p6s9c861v5de86hf2a9h6.apps.googleusercontent.com";
const CLIENT_SECRET = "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";
const SUFFIX        = " Comment your score!";

const tokens = JSON.parse(readFileSync(TOKEN_FILE, "utf8"));
const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET);
oauth2Client.setCredentials(tokens);
oauth2Client.on("tokens", (t) => writeFileSync(TOKEN_FILE, JSON.stringify({ ...tokens, ...t }, null, 2)));

const youtube = google.youtube({ version: "v3", auth: oauth2Client });

// Fetch all uploads
console.log("Fetching your channel's uploads...");
const channelRes = await youtube.channels.list({ part: ["contentDetails"], mine: true });
const uploadsPlaylistId = channelRes.data.items[0].contentDetails.relatedPlaylists.uploads;

let videos = [];
let pageToken = undefined;
do {
  const res = await youtube.playlistItems.list({
    part: ["snippet"],
    playlistId: uploadsPlaylistId,
    maxResults: 50,
    pageToken,
  });
  videos.push(...res.data.items.map((i) => ({ id: i.snippet.resourceId.videoId, title: i.snippet.title })));
  pageToken = res.data.nextPageToken;
} while (pageToken);

console.log(`Found ${videos.length} video(s) total.`);

// Filter: only those that don't already have the suffix
const toUpdate = videos.filter((v) => !v.title.includes(SUFFIX));
console.log(`${toUpdate.length} video(s) need the suffix added.\n`);

for (const { id, title } of toUpdate) {
  const newTitle = title + SUFFIX;
  // Fetch snippet to get categoryId (required for update)
  const details = await youtube.videos.list({ part: ["snippet"], id });
  const snippet = details.data.items[0]?.snippet;
  if (!snippet) { console.warn(`⚠️  Could not fetch snippet for ${id}`); continue; }

  await youtube.videos.update({
    part: ["snippet"],
    requestBody: {
      id,
      snippet: { ...snippet, title: newTitle },
    },
  });
  console.log(`✅ Updated: "${newTitle}"`);
}

console.log("\n🎉 All titles updated.");
