/**
 * youtube-auth.mjs — Run this ONCE to authorize YouTube access.
 *
 * Usage:
 *   node scripts/youtube-auth.mjs
 *
 * It will open a browser, ask you to sign in to Google, then save
 * your refresh token to scripts/youtube-tokens.json.
 * Keep that file safe — never commit it to git.
 */

import { google } from "googleapis";
import http from "http";
import { writeFileSync } from "fs";
import { exec } from "child_process";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CLIENT_ID     = "642408374250-j7vng0rrb40p6s9c861v5de86hf2a9h6.apps.googleusercontent.com";
const CLIENT_SECRET = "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";
const REDIRECT_URI  = "http://localhost:3000/callback";
const TOKEN_FILE    = path.join(__dirname, "youtube-tokens.json");

const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: "offline",
  scope: [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl",
  ],
  prompt: "consent", // always return refresh_token
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:3000");
  if (url.pathname !== "/callback") { res.writeHead(404); res.end(); return; }

  const code = url.searchParams.get("code");
  if (!code) { res.writeHead(400); res.end("No code received"); return; }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    writeFileSync(TOKEN_FILE, JSON.stringify(tokens, null, 2));
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(`<h1 style="font-family:sans-serif;padding:40px;color:green">
      ✅ Authorization successful!<br>You can close this tab and return to the terminal.
    </h1>`);
    console.log("\n✅ Tokens saved to scripts/youtube-tokens.json");
    console.log("Refresh token:", tokens.refresh_token);
    server.close();
    process.exit(0);
  } catch (e) {
    res.writeHead(500); res.end("Error: " + e.message);
    console.error("Error getting tokens:", e.message);
  }
});

server.listen(3000, () => {
  console.log("\n🔑 YouTube OAuth — Opening browser for authorization...");
  console.log("\nIf browser does not open, paste this URL manually:");
  console.log(authUrl + "\n");

  const cmd =
    process.platform === "win32" ? `start "" "${authUrl}"` :
    process.platform === "darwin" ? `open "${authUrl}"` :
    `xdg-open "${authUrl}"`;
  exec(cmd);
});
