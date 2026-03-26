/**
 * WhatsApp Outreach Script — Affiliate Program
 *
 * Setup:
 *   npm install whatsapp-web.js qrcode-terminal
 *
 * Usage:
 *   node scripts/whatsapp-outreach.mjs
 *
 * Add phone numbers to the NUMBERS array below (with country code, no + or spaces).
 * e.g. "919876543210" for an Indian number +91 98765 43210
 *
 * The script will:
 *   1. Show a QR code — scan it with your WhatsApp to log in
 *   2. Send the message to each number with a random 70–250 second delay
 *   3. Log progress and save a report to whatsapp-outreach-log.json
 */

import pkg from "whatsapp-web.js";
import qrcode from "qrcode-terminal";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const { Client, LocalAuth } = pkg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── CONFIGURE HERE ──────────────────────────────────────────────────────────

/** Phone numbers with country code, no + or spaces */
const NUMBERS = [
  // Paste numbers here, e.g.:
  // "919876543210",
  // "919823490410",
];

/** Message to send — use {name} if you have names, otherwise leave as-is */
const MESSAGE = `Hi Sir/Ma'am! 👋

I'm Arjun, and I've built an AI-powered question bank for students — they can practice chapter-wise, difficulty-wise, and marks-wise to prepare smarter for exams.

We're running an **affiliate program** for educators like you:
• Share your unique affiliate code with your students
• Earn ₹50 for every student who purchases using your code
• Track all purchases from your personal affiliate dashboard
• Payouts processed regularly

If you're interested, I'll send you your affiliate code right away!

Feel free to reply or ask any questions 🙏`;

/** Delay range in seconds — script picks a random value in this range */
const MIN_DELAY_SEC = 70;
const MAX_DELAY_SEC = 250;

// ─────────────────────────────────────────────────────────────────────────────

const LOG_FILE = path.join(__dirname, "whatsapp-outreach-log.json");

function randomDelay() {
  return (
    Math.floor(Math.random() * (MAX_DELAY_SEC - MIN_DELAY_SEC + 1)) +
    MIN_DELAY_SEC
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

function saveLog(log) {
  fs.writeFileSync(LOG_FILE, JSON.stringify(log, null, 2));
}

function loadLog() {
  if (fs.existsSync(LOG_FILE)) {
    return JSON.parse(fs.readFileSync(LOG_FILE, "utf8"));
  }
  return {};
}

async function main() {
  if (NUMBERS.length === 0) {
    console.error("❌ No numbers in NUMBERS array. Add phone numbers and re-run.");
    process.exit(1);
  }

  const log = loadLog();
  const pending = NUMBERS.filter((n) => !log[n] || log[n].status !== "sent");

  console.log(`\n📋 Total numbers: ${NUMBERS.length}`);
  console.log(`✅ Already sent:  ${NUMBERS.length - pending.length}`);
  console.log(`⏳ Pending:       ${pending.length}\n`);

  if (pending.length === 0) {
    console.log("All messages already sent! Check whatsapp-outreach-log.json for the report.");
    process.exit(0);
  }

  const client = new Client({
    authStrategy: new LocalAuth({ clientId: "outreach" }),
    puppeteer: {
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    },
  });

  client.on("qr", (qr) => {
    console.log("📱 Scan this QR code with WhatsApp on your phone:\n");
    qrcode.generate(qr, { small: true });
  });

  client.on("authenticated", () => console.log("🔐 Authenticated!\n"));
  client.on("ready", async () => {
    console.log("✅ WhatsApp ready. Starting outreach...\n");

    for (let i = 0; i < pending.length; i++) {
      const number = pending[i];
      const chatId = `${number}@c.us`;

      try {
        // Check if number exists on WhatsApp
        const isRegistered = await client.isRegisteredUser(chatId);
        if (!isRegistered) {
          console.log(`⚠️  [${i + 1}/${pending.length}] ${number} — not on WhatsApp, skipping`);
          log[number] = { status: "skipped", reason: "not on WhatsApp", timestamp: new Date().toISOString() };
          saveLog(log);
          continue;
        }

        await client.sendMessage(chatId, MESSAGE);
        log[number] = { status: "sent", timestamp: new Date().toISOString() };
        saveLog(log);
        console.log(`✅ [${i + 1}/${pending.length}] Sent to ${number}`);
      } catch (err) {
        log[number] = { status: "error", error: err.message, timestamp: new Date().toISOString() };
        saveLog(log);
        console.log(`❌ [${i + 1}/${pending.length}] Failed for ${number}: ${err.message}`);
      }

      // Wait before next message (skip delay after last one)
      if (i < pending.length - 1) {
        const delaySec = randomDelay();
        console.log(`   ⏱  Waiting ${formatTime(delaySec)} before next message...\n`);
        await sleep(delaySec * 1000);
      }
    }

    console.log("\n🎉 Done! Full report saved to whatsapp-outreach-log.json");
    await client.destroy();
    process.exit(0);
  });

  client.on("auth_failure", (msg) => {
    console.error("❌ Auth failed:", msg);
    process.exit(1);
  });

  client.initialize();
}

main();
