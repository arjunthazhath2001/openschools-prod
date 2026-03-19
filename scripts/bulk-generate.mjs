/**
 * bulk-generate.mjs
 *
 * For every show that has no questions yet, assigns a niche from the rotation,
 * generates 5 questions, activates all of them, then generates audio.
 *
 * Usage:  node scripts/bulk-generate.mjs
 *
 * Optional env:
 *   API_URL=https://api.openschools.space  (default)
 *   QUESTIONS_PER_SHOW=5                   (default)
 */

const API     = process.env.API_URL ?? "https://api.openschools.space";
const COUNT   = Number(process.env.QUESTIONS_PER_SHOW ?? 5);
const DELAY   = 2000; // ms between shows — be kind to ElevenLabs rate limits

const NICHES = [
  "Dog Lovers",
  "Cat Lovers",
  "Food Lovers",
  "Couples",
  "Travelers",
  "Fitness Freaks",
  "Movie Fans",
  "Sports Fans",
  "Students",
  "Tech Fans",
  "Music Lovers",
  "Parents",
  "Cricket Fans",
  "Gamers",
  "Book Lovers",
  "Entrepreneurs",
  "Coffee Lovers",
  "Nature Lovers",
  "Fashion Lovers",
  "Anime Fans",
];

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`${method} ${path} → ${res.status}: ${err.error ?? res.statusText}`);
  }
  return res.json();
}

async function main() {
  log("Fetching all shows…");
  const shows = await api("GET", "/quiz/shows");
  const empty = shows.filter((s) => s._count.questions === 0);

  log(`Total shows: ${shows.length}  |  Empty (no questions): ${empty.length}`);
  if (empty.length === 0) { log("Nothing to do — all shows have questions."); return; }

  let nicheIndex = 0;

  for (let i = 0; i < empty.length; i++) {
    const show = empty[i];
    const niche = NICHES[nicheIndex % NICHES.length];
    nicheIndex++;

    log(`\n[${i + 1}/${empty.length}] Show ${show.id} "${show.title}" → niche: ${niche}`);

    // 1. Generate questions (also sets niche + hook on the show)
    log("  Generating questions…");
    let result;
    try {
      result = await api("POST", `/quiz/shows/${show.id}/questions/generate`, {
        count: COUNT,
        niche,
      });
    } catch (e) {
      log(`  ❌ Generate failed: ${e.message} — skipping`);
      continue;
    }
    const questions = result.questions ?? [];
    log(`  ✅ ${questions.length} questions generated`);

    // 2. Activate all questions
    log("  Activating questions…");
    for (const q of questions) {
      try {
        await api("POST", `/quiz/shows/${show.id}/questions/${q.id}/activate`);
      } catch (e) {
        log(`  ⚠️  Activate Q${q.id} failed: ${e.message}`);
      }
    }
    log("  ✅ All questions activated");

    // 3. Generate audio (hook + all questions)
    log("  Generating audio (ElevenLabs)…");
    try {
      await api("POST", `/quiz/shows/${show.id}/generate-audio`);
      log("  ✅ Audio generated");
    } catch (e) {
      log(`  ⚠️  Audio generation failed: ${e.message}`);
    }

    if (i < empty.length - 1) {
      log(`  Waiting ${DELAY}ms before next show…`);
      await sleep(DELAY);
    }
  }

  log("\n✅ Bulk generation complete!");
}

main().catch((e) => { console.error("Fatal:", e.message); process.exit(1); });
