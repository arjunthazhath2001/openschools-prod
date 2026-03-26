/**
 * Automated SEO content filler for syllabi.
 * Fills: title, meta_title, meta_description, content (markdown)
 * Skips syllabi that already have all 4 fields populated.
 *
 * Usage:
 *   node scripts/fill-seo-content.mjs              # fill all missing
 *   node scripts/fill-seo-content.mjs --dry-run    # preview without saving
 *   node scripts/fill-seo-content.mjs --id 42      # fill one specific syllabus
 *   node scripts/fill-seo-content.mjs --limit 5    # fill at most 5
 */

import { createRequire } from "module";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, "..");

// Load packages from their locations in the pnpm workspace
const requireFromDb  = createRequire(resolve(root, "packages/database/package.json"));
const requireFromApi = createRequire(resolve(root, "apps/api/package.json"));

const pg        = requireFromDb("pg");
const Anthropic  = requireFromApi("@anthropic-ai/sdk");

// ── Load env ──────────────────────────────────────────────────────────────────
const envPath = resolve(root, "apps/api/.env");
const env = Object.fromEntries(
  readFileSync(envPath, "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => {
      const idx = l.indexOf("=");
      return [l.slice(0, idx).trim(), l.slice(idx + 1).trim().replace(/^"|"$/g, "")];
    })
);

const DATABASE_URL = env.DATABASE_URL;
const ANTHROPIC_API_KEY = env.ANTHROPIC_API_KEY;

if (!DATABASE_URL || !ANTHROPIC_API_KEY) {
  console.error("Missing DATABASE_URL or ANTHROPIC_API_KEY in apps/api/.env");
  process.exit(1);
}

// ── Args ──────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const specificId = args.includes("--id") ? parseInt(args[args.indexOf("--id") + 1]) : null;
const limit = args.includes("--limit") ? parseInt(args[args.indexOf("--limit") + 1]) : null;

// ── Clients ───────────────────────────────────────────────────────────────────
const pool = new pg.Pool({ connectionString: DATABASE_URL });
const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

// ── Fetch syllabi ─────────────────────────────────────────────────────────────
async function fetchSyllabi() {
  const whereId = specificId ? `AND s.id = ${specificId}` : "";
  const limitClause = limit ? `LIMIT ${limit}` : "";

  const { rows } = await pool.query(`
    SELECT
      s.id,
      s.container_slug,
      s.title,
      s.meta_title,
      s.meta_description,
      s.content,
      s.hero_image_url,
      i.name  AS institution_name,
      b.name  AS board_name,
      g.name  AS grade_name,
      sub.name AS subject_name
    FROM syllabi s
    LEFT JOIN institutions i ON i.id = s.institution_id
    LEFT JOIN boards        b ON b.id = s.board_id
    LEFT JOIN grades        g ON g.id = s.grade_id
    LEFT JOIN subjects      sub ON sub.id = s.subject_id
    WHERE s.is_active = true
      AND (
        s.title            IS NULL OR s.title            = '' OR
        s.meta_title       IS NULL OR s.meta_title       = '' OR
        s.meta_description IS NULL OR s.meta_description = '' OR
        s.content          IS NULL OR s.content          = ''
      )
      ${whereId}
    ORDER BY s.id ASC
    ${limitClause}
  `);
  return rows;
}

// ── Generate content via Claude ────────────────────────────────────────────────
async function generateContent(syllabus) {
  const { institution_name, board_name, grade_name, subject_name, container_slug } = syllabus;

  const context = [
    board_name && `Board: ${board_name}`,
    grade_name && `Grade/Class: ${grade_name}`,
    subject_name && `Subject: ${subject_name}`,
    institution_name && `Institution Type: ${institution_name}`,
    `URL slug: ${container_slug}`,
  ]
    .filter(Boolean)
    .join("\n");

  const prompt = `You are writing SEO content for OpenSchools, an Indian educational platform where students can practice exam questions by chapter and mark type.

Syllabus details:
${context}

Generate SEO content for this syllabus page. Return a JSON object with exactly these 4 keys:
- "title": Page heading shown on the page (plain text, ~60 chars). Example: "CBSE Class 12 Physics Questions & Study Material"
- "meta_title": Browser tab / search result title (plain text, ~65 chars, include "| OpenSchools"). Example: "CBSE Class 12 Physics Questions | Practice & Study Material | OpenSchools"
- "meta_description": Search result snippet (plain text, 140–160 chars, mention practice questions, board, subject). Example: "Practice CBSE Class 12 Physics important questions by chapter. Access study material and prepare for board exams with OpenSchools."
- "content": Full page content in Markdown (800–1500 words). Structure it like this sample:

## {Board} Class {Grade} {Subject} Questions, Study Material, and Practice Resources

Short intro paragraph about the subject and its importance for exams.

> A relevant tip or quote about the subject.

---

## What Students Learn in Class {Grade} {Subject}

List of major topics covered.

---

## Importance of Practicing {Subject} Questions

Bullet points about why practice matters.

---

## Textbooks and Study Resources

Info about standard textbooks (NCERT or relevant for this board/institution).

---

## How OpenSchools Helps Students Practice

List of what OpenSchools provides.

---

## Tips to Score Better in {Subject} Exams

Numbered tips for exam preparation.

---

## Frequently Asked Questions

3–4 Q&A pairs relevant to this subject and board.

---

## Start Practicing

Short closing paragraph encouraging students to start practicing.

Rules:
- Keep content factually accurate for the Indian education system
- Mention the specific board/grade/subject throughout
- Do NOT invent specific book names unless you are confident they exist for this board
- Return ONLY valid JSON, no markdown fences around it`;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
  });

  const text = response.content[0].text.trim();

  // Strip markdown fences if Claude added them despite instructions
  const jsonStr = text.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

  try {
    return JSON.parse(jsonStr);
  } catch {
    throw new Error(`Claude returned invalid JSON:\n${text.slice(0, 300)}`);
  }
}

// ── Update DB ─────────────────────────────────────────────────────────────────
async function updateSyllabus(id, data) {
  await pool.query(
    `UPDATE syllabi
     SET title = $1, meta_title = $2, meta_description = $3, content = $4, updated_at = NOW()
     WHERE id = $5`,
    [data.title, data.meta_title, data.meta_description, data.content, id]
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log(`Mode: ${DRY_RUN ? "DRY RUN (no DB writes)" : "LIVE"}`);
  if (specificId) console.log(`Targeting syllabus id=${specificId}`);
  if (limit) console.log(`Limit: ${limit}`);

  const syllabi = await fetchSyllabi();
  console.log(`\nFound ${syllabi.length} syllabi with missing SEO content.\n`);

  if (syllabi.length === 0) {
    console.log("Nothing to do.");
    await pool.end();
    return;
  }

  let done = 0;
  let failed = 0;

  for (const s of syllabi) {
    const label = `[${s.id}] ${s.board_name ?? s.institution_name} ${s.grade_name ?? ""} ${s.subject_name}`.trim();
    process.stdout.write(`${label} … `);

    try {
      const generated = await generateContent(s);

      if (DRY_RUN) {
        console.log("(dry-run, skipping save)");
        console.log("  title:", generated.title);
        console.log("  meta_title:", generated.meta_title);
        console.log("  meta_description:", generated.meta_description);
        console.log("  content length:", generated.content?.length ?? 0, "chars\n");
      } else {
        await updateSyllabus(s.id, generated);
        console.log("saved.");
        done++;
      }
    } catch (err) {
      console.log("FAILED:", err.message);
      failed++;
    }

    // Small delay to avoid rate-limiting
    await new Promise((r) => setTimeout(r, 500));
  }

  console.log(`\nDone. ${done} saved, ${failed} failed.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  pool.end();
  process.exit(1);
});
