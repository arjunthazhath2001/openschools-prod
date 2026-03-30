/**
 * SEO Content Filler — CBSE Class 10 French
 *
 * Fetches the current state of the French syllabus, then upserts:
 *   - Main syllabus meta_title, meta_description, content
 *   - Sub-pages: syllabus, important-questions, revision-notes, previous-year-papers
 *
 * Usage (run on VPS or locally with API running):
 *   node scripts/fill-french-seo.mjs
 *   API_URL=http://localhost:5000 node scripts/fill-french-seo.mjs
 *   DRY_RUN=1 node scripts/fill-french-seo.mjs   ← prints what would be sent, no writes
 */

const API     = process.env.API_URL ?? "http://localhost:5000";
const DRY_RUN = process.env.DRY_RUN === "1";

// ─── Main syllabus update ──────────────────────────────────────────────────────

const SYLLABUS_UPDATE = {
  meta_title: "CBSE Class 10 French Syllabus 2025-26 | Practice Questions — OpenSchools",
  meta_description:
    "Practice CBSE Class 10 French questions by chapter — grammar, reading, writing, and literature. 400+ questions, free access. Covers the full 2025-26 board syllabus.",
  content: `## About CBSE Class 10 French

French is one of the more scoring subjects at the Class 10 level if you know where the marks come from. The board exam (paper code 018) tests four areas — reading, writing, grammar, and literature — with 20 marks each, plus a 20-mark oral component.

Most students who lose marks do so on grammar and writing, not because they don't know the language, but because they haven't practised the exact formats the examiner expects. Tense-based exercises and letter-writing follow strict patterns that become second nature once you've drilled them.

## What Makes a Difference in Results

The students who score above 85 in French typically share a few habits: they've done at least five past board papers, they know irregular verb conjugations cold, and they've memorised the salutation and closing formulas for both formal and informal letters.

Practice questions filtered by chapter — especially for grammar and comprehension — are the most efficient way to prepare. That's exactly what this page is built for.`,
};

// ─── Sub-page definitions ──────────────────────────────────────────────────────

const SUB_PAGES = [
  {
    slug:             "syllabus",
    page_type:        "syllabus",
    title:            "CBSE Class 10 French Syllabus 2025-26",
    meta_title:       "CBSE Class 10 French Syllabus 2025-26 — Full Curriculum | OpenSchools",
    meta_description: "Complete CBSE Class 10 French syllabus for 2025-26. Covers reading, writing, grammar, and literature sections with mark distribution and exam pattern.",
    sort_order:       1,
    content: `## CBSE Class 10 French Syllabus 2025-26

The Class 10 French board exam carries 100 marks — 80 for the written paper and 20 for the oral assessment.

## Written Exam — 80 Marks

### Section A: Reading Comprehension — 20 Marks

Two unseen passages, usually a longer prose text and a shorter practical text (advertisement, notice, or short email). Questions test your ability to find specific information, understand the main idea, and infer meaning from context.

### Section B: Writing — 20 Marks

Formal and informal letter writing, email composition, and short paragraph or postcard writing on a given topic. Format marks are easy to score — the opening salutation, closing formula, and layout all carry weight.

### Section C: Grammar — 20 Marks

Fill-in-the-blanks and sentence transformation exercises. Topics covered:

- **Tenses**: Présent, Passé composé, Imparfait, Futur simple
- **Negation**: ne...pas, ne...jamais, ne...rien, ne...plus, ne...personne
- **Interrogative forms**: Inversion, est-ce que, question words
- **Pronouns**: Direct, indirect, y, en
- **Prepositions and articles**: de, du, de la, des with places and quantities

### Section D: Literature — 20 Marks

Comprehension and translation of a prescribed literary extract. Questions ask you to find equivalents, complete summaries, answer in French, and translate selected sentences.

## Oral Exam — 20 Marks

Conducted internally, the oral covers reading a short passage aloud, conversation on everyday topics, and describing a picture or situation.

## How Marks Are Distributed

| Section | Skill Tested | Marks |
|---|---|---|
| A | Reading comprehension | 20 |
| B | Writing (letters, paragraphs) | 20 |
| C | Grammar | 20 |
| D | Literature | 20 |
| Oral | Speaking and listening | 20 |
| **Total** | | **100** |`,
  },

  {
    slug:             "important-questions",
    page_type:        "important-questions",
    title:            "Important Questions — CBSE Class 10 French",
    meta_title:       "CBSE Class 10 French Important Questions for Board Exam | OpenSchools",
    meta_description: "Most important CBSE Class 10 French questions for board exam preparation. Grammar, writing formats, and comprehension questions that appear most frequently.",
    sort_order:       2,
    content: `## Important Questions for CBSE Class 10 French Board Exam

These are the question types and topics that come up in board exams year after year. If you're short on time, focus here first.

## Grammar — The Highest Priority Section

Grammar questions in Section C follow predictable patterns. The topics below account for almost every mark in this section.

### Tenses (Always in the Exam)

**Passé composé vs Imparfait** is the most tested concept. Use passé composé for completed actions ("I ate"), imparfait for background, habits, or ongoing states ("I was eating", "I used to eat").

**Futur simple** for irregular verbs — these are non-negotiable to memorise:
- aller → **ir**-ai, ir-as, ir-a...
- faire → **fer**-ai
- être → **ser**-ai
- avoir → **aur**-ai
- vouloir → **voudr**-ai
- pouvoir → **pourr**-ai

### Negation (Easy Marks)

The *ne...pas* family is straightforward once you know the position rules. In passé composé, *ne* and *pas* wrap around the auxiliary: *Je n'ai pas mangé*. For other negatives (*jamais, rien, plus, personne*), the same structure applies.

### Interrogative Transformation

You'll be asked to turn statements into questions using inversion or *est-ce que*. Know both forms and when to use a hyphen in inversion (*Parle-t-il ?*).

## Writing — Scoring Made Predictable

### Letter Writing Format

**Formal letter** (to a company, official, or unknown person):
- Top right: Lieu, date
- Objet: (one-line subject)
- Monsieur/Madame,
- Body (purpose → details → request)
- Formule de politesse (e.g., *Veuillez agréer, Monsieur, l'expression de mes salutations distinguées.*)
- Signature

**Informal letter** (to a friend, pen pal):
- Top right: Lieu, date
- Cher/Chère + prénom,
- Body
- *Amicalement* / *Bisous* / *Ton ami(e)*
- Signature

Practice five of each before the exam. Format marks alone are worth several points.

## Reading Comprehension — Strategy Matters

Read the questions before the passage. Answers almost always appear in order in the text. Look for key words from the question in the passage — the examiner rewards candidates who quote or closely paraphrase the original.

## Literature — Predictable Once You Know the Text

The prescribed extract questions follow a pattern: find equivalents (synonyms from the text), true/false with justification, and translation of 2-3 sentences. Read your prescribed text multiple times until you can identify where any sentence comes from.`,
  },

  {
    slug:             "revision-notes",
    page_type:        "revision-notes",
    title:            "Revision Notes — CBSE Class 10 French",
    meta_title:       "CBSE Class 10 French Revision Notes — Grammar & Writing Tips | OpenSchools",
    meta_description: "Quick revision notes for CBSE Class 10 French. Covers all tenses, negation, interrogative forms, pronouns, letter formats, and exam tips.",
    sort_order:       3,
    content: `## CBSE Class 10 French — Revision Notes

A reference for the grammar rules and writing formats you need before the exam. Read through these the night before and keep them handy during your last week of revision.

## Tenses — Quick Reference

### Présent
Used for ongoing actions, habits, and general truths.
- Regular -ER: parler → parl-e, -es, -e, -ons, -ez, -ent
- Regular -IR: finir → finis, finis, finit, finissons, finissez, finissent
- Regular -RE: vendre → vends, vends, vend, vendons, vendez, vendent
- Irregular (must memorise): être, avoir, aller, faire, vouloir, pouvoir, prendre, venir

### Passé Composé
For completed past actions. Auxiliary (avoir or être) + past participle.

Verbs using **être**: all movement/state verbs (aller, venir, partir, arriver, entrer, sortir, naître, mourir, rester, tomber, monter, descendre, retourner, passer) + all reflexive verbs. Past participle agrees with subject for être verbs.

### Imparfait
For descriptions, habits, or ongoing past states. Take the *nous* present stem + -ais, -ais, -ait, -ions, -iez, -aient.
- Example: nous parlons → parl- → je **parlais**, tu **parlais**, il **parlait**...

### Futur Simple
For future plans. Infinitive + -ai, -as, -a, -ons, -ez, -ont. Drop final -e from -re verbs.
- Irregular stems: ir- (aller), fer- (faire), ser- (être), aur- (avoir), viend- (venir), voudr- (vouloir), pourr- (pouvoir), devr- (devoir), saur- (savoir)

## Negation

| Negative | Meaning | Example |
|---|---|---|
| ne...pas | not | Je **ne** mange **pas**. |
| ne...jamais | never | Il **ne** vient **jamais**. |
| ne...rien | nothing | Elle **ne** dit **rien**. |
| ne...plus | no longer | Nous **n'**habitons **plus** ici. |
| ne...personne | nobody | Je **ne** vois **personne**. |

In passé composé: *ne* before auxiliary, negation word after — except *personne* which goes after the past participle.

## Pronouns

| Pronoun | Replaces | Position |
|---|---|---|
| le, la, les | Direct object | Before verb |
| lui, leur | Indirect object | Before verb |
| y | Place / à + thing | Before verb |
| en | de + noun / quantity | Before verb |

## Articles with Places

| Context | Use |
|---|---|
| In/to a masculine country | au (Je vais **au** Japon) |
| In/to a feminine country | en (Elle est **en** France) |
| In/to a plural country | aux (Nous allons **aux** États-Unis) |
| In/to a city | à (Il habite **à** Paris) |

## Letter Closings to Memorise

**Formal:** *Veuillez agréer, Monsieur/Madame, l'expression de mes salutations distinguées.*

**Semi-formal:** *Dans l'attente de votre réponse, je vous adresse mes cordiales salutations.*

**Informal:** *Amicalement* / *À bientôt* / *Grosses bises* / *Ton ami(e) + prénom*

## Last-Week Exam Tips

- Write the date as: *Paris, le 15 mars 2026*
- Underline the object line in formal letters (*Objet:*)
- In comprehension, never leave a question blank — partial marks are possible
- Check verb agreement with subject every time you write a sentence
- For oral: speak at a steady pace, don't rush — pronunciation marks are given for clarity, not speed`,
  },

  {
    slug:             "previous-year-papers",
    page_type:        "previous-year-papers",
    title:            "CBSE Class 10 French Previous Year Papers",
    meta_title:       "CBSE Class 10 French Previous Year Question Papers | OpenSchools",
    meta_description: "CBSE Class 10 French previous year board exam papers with solutions. Practice with real exam questions to understand the pattern and improve your score.",
    sort_order:       4,
    content: `## CBSE Class 10 French Previous Year Board Papers

Working through past papers is the single most effective way to prepare for the board exam. The question types, mark distribution, and difficulty level stay remarkably consistent year to year — once you've done three or four papers, the exam will feel familiar.

## Why Past Papers Work

The examiners follow a set structure. Reading comprehension passages always test the same skills: finding specific information, inferring meaning, and understanding vocabulary in context. Grammar questions repeat the same verb tenses and structures. Letter prompts follow the same scenarios. There are no surprises once you know the pattern.

## How to Use Past Papers Effectively

**Timed practice**: Sit with a past paper under exam conditions — 3 hours, no help. This reveals whether your time management is realistic. Most students discover they spend too long on grammar and rush the writing section.

**Mark your own work**: After the exam, compare your answers against the marking scheme. Pay attention to *why* marks are given or deducted — the reasons are instructive.

**Target your weaknesses**: If you lose marks in the same section every time, spend a focused week on just that area using the practice questions on this page.

## What to Expect in the Current Year

The CBSE paper consistently follows this structure:
- Section A (Reading): Two passages, 8-10 questions
- Section B (Writing): One formal letter + one informal task, or two writing tasks
- Section C (Grammar): 10-12 fill-in-the-blank or transformation questions
- Section D (Literature): Comprehension + translation of prescribed text

The total time is 3 hours. Most students who score well say the grammar section takes about 25-30 minutes, leaving adequate time for writing and comprehension.`,
  },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

async function patch(url, body) {
  if (DRY_RUN) {
    console.log(`[DRY RUN] PATCH ${url}`);
    console.log(JSON.stringify(body, null, 2));
    return { ok: true, status: 200 };
  }
  const res = await fetch(url, {
    method:  "PATCH",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`PATCH ${url} failed [${res.status}]: ${text}`);
  }
  return res;
}

async function post(url, body) {
  if (DRY_RUN) {
    console.log(`[DRY RUN] POST ${url}`);
    console.log(JSON.stringify(body, null, 2));
    return { ok: true, status: 201 };
  }
  const res = await fetch(url, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error(`POST ${url} failed [${res.status}]: ${text}`);
  }
  return res;
}

// ─── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`API: ${API}  |  DRY_RUN: ${DRY_RUN}`);
  console.log("─".repeat(60));

  // 1. Fetch French syllabus
  const syllabusRes = await fetch(
    `${API}/academic/school/boards/cbse/grades/class-10/subjects/french`
  );
  if (!syllabusRes.ok) {
    console.error("Could not fetch French syllabus. Is the API running?");
    process.exit(1);
  }
  const syllabus = await syllabusRes.json();
  console.log(`Found: "${syllabus.title}" (ID: ${syllabus.id})`);
  console.log(
    `Units: ${syllabus.units?.map((u) => u.name).join(", ") || "none"}`
  );
  console.log("");

  // 2. Update main syllabus
  console.log("Updating main syllabus meta + content...");
  await patch(`${API}/academic/syllabi/${syllabus.id}`, SYLLABUS_UPDATE);
  console.log("✓ Syllabus updated\n");

  // 3. Fetch existing sub-pages
  const spRes = await fetch(`${API}/academic/syllabi/${syllabus.id}/sub-pages`);
  const existingSubPages = spRes.ok ? await spRes.json() : [];
  const existingBySlug = new Map(existingSubPages.map((p) => [p.slug, p]));
  console.log(
    `Existing sub-pages: ${existingSubPages.map((p) => p.slug).join(", ") || "none"}\n`
  );

  // 4. Upsert each sub-page
  for (const sp of SUB_PAGES) {
    const existing = existingBySlug.get(sp.slug);
    if (existing) {
      console.log(`Updating sub-page: ${sp.slug} (ID: ${existing.id})`);
      await patch(`${API}/academic/sub-pages/${existing.id}`, sp);
      console.log(`✓ Updated: ${sp.slug}\n`);
    } else {
      console.log(`Creating sub-page: ${sp.slug}`);
      await post(`${API}/academic/syllabi/${syllabus.id}/sub-pages`, sp);
      console.log(`✓ Created: ${sp.slug}\n`);
    }
  }

  console.log("─".repeat(60));
  console.log("Done. Pages updated:");
  console.log(`  /school/cbse/10/french`);
  for (const sp of SUB_PAGES) {
    console.log(`  /school/cbse/10/french/${sp.slug}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
