import Anthropic from "@anthropic-ai/sdk";
import Supermemory from "supermemory";
import { prisma } from "@repo/database";
import { cacheDelPattern } from "../../config/redis.js";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GenerateParams {
  syllabus_id:           number;
  chapter_id:            number;
  subtopic_ids:          number[];
  mark_ids:              number[];
  difficulty_level_ids:  number[];
  mode_id:               number;
  count:                 number;
  question_type_ids?:    number[];
  exam_track?:           "BASIC" | "STANDARD" | null;
  is_competency_based?:  boolean;
}

interface GeneratedQuestion {
  question_text:        string;
  answer_text:          string;
  quiz_question:        string;
  quiz_expected_answer: string;
  evaluation_type:      "TEXT" | "NUMERIC";
  difficulty_level:     string;
  subtopic_name:        string;
  mark_value:           number;
  question_type_name:   string | null;
  question_diagram_svg: string | null;
  answer_diagram_svg:   string | null;
  exam_probability:     "LOW" | "MEDIUM" | "HIGH" | null;
}

// ─── Prompt builder ───────────────────────────────────────────────────────────
//
// Returns two blocks:
//   staticBlock  — syllabus config + guidelines + output format rules.
//                  Same for every subtopic call within a session → eligible for
//                  Anthropic prompt caching (cache_control: ephemeral, 5-min TTL).
//   dynamicBlock — subtopic metadata + SuperMemory templates/context.
//                  Changes every call → never cached.

interface PromptBlocks {
  staticBlock:  string;
  dynamicBlock: string;
}

function buildSystemPrompt(args: {
  syllabusTitle:        string;
  chapterName:          string;
  subtopics:            { id: number; name: string }[];
  marks:                { id: number; value: number }[];
  types:                { id: number; name: string }[] | null;
  difficulties:         { level: string; count: number }[];
  modeName:             string;
  count:                number;
  kvBlock:              string;
  guidelines:           string;
  context:              string;
  templates:            string;
  showExamProbability:  boolean;
  isCompetencyBased:    boolean;
}): PromptBlocks {
  // ── Static block (cached per syllabus session) ────────────────────────────
  const staticBlock = `You are an expert question generator for academic content. Your primary goal is to generate questions that are highly likely to appear in the actual board or competitive exam. Think like an experienced teacher who has studied 10+ years of previous year question papers — every question you generate should feel like it belongs in a real exam paper, not a textbook exercise. Prioritise question patterns, phrasing styles, and subtopics that recur across multiple years of PYQs. A student who practises your questions should feel well-prepared for the real exam.

SYLLABUS: ${args.syllabusTitle}

SYLLABUS-SPECIFIC CONFIGURATION:
${args.kvBlock}

SYLLABUS GUIDELINES:
${args.guidelines}

TABLE STRUCTURE BINDING RULE (CRITICAL):
If canonical table templates are provided in the dynamic context below for this subtopic, you MUST:
1. Follow the exact table structure — do NOT invent new columns.
2. Do NOT remove columns that are present in the template.
3. Do NOT add conceptual columns (e.g., a "Firm" column) unless explicitly present in the template.
4. Do NOT create placeholder or empty tables.
5. Use the retrieved template as the single structural authority for any table in question_text or answer_text.
If no template is provided, use the standard board-accepted format for this syllabus.

OUTPUT FORMAT (MANDATORY):
Return ONLY a valid JSON array. No markdown, no explanation, no wrapping text.
Each object must have exactly these fields:
- "question_text": the full, detailed exam question. If the SYLLABUS GUIDELINES require bilingual output (e.g. French + English translation), include both languages within this field — original language first, then the English translation on the next line in parentheses, e.g. "Question en français\n(English Translation: Question in English)".
- "answer_text": a comprehensive answer/solution with step-by-step explanation where applicable. If the SYLLABUS GUIDELINES require bilingual output, include both languages within this field — original language first, then the English translation. Every answer MUST end with a "Trick to Remember" section. Keep it to 2–3 lines normally; extend to 4–5 lines only if the concept genuinely needs more to make sense — never pad for the sake of length. The trick must be immediately understandable to a complete layman with no subject background — if a common person on the street cannot grasp it in one read, simplify it further. Rules for the trick: (1) write in ENGLISH — except when the syllabus subject is Hindi, in which case the trick may be written in Hindi; (2) choose the format that fits best — use an acronym when the first letters of key terms map cleanly to a memorable word or phrase; otherwise use a vivid association with something universally familiar such as a school situation, a food item, a Bollywood/Hollywood celebrity, a sports star, or a moment from cricket/football/cinema; (3) it does not need to be funny — just memorable and respectful; (4) never use obscure references, technical analogies, or anything requiring prior subject knowledge to understand the trick itself.
- "quiz_question": a concise interactive version suitable for a quiz app (shorter than question_text)
- "quiz_expected_answer": the exact expected answer for automated evaluation (brief and precise)
- "evaluation_type": "NUMERIC" ONLY when the student must perform arithmetic (addition, subtraction, multiplication, division, or accounting calculations) to arrive at the answer, and the final answer is a single calculated number (e.g. "Calculate the profit: ___" → 4500, "Find the area: ___" → 24). Use "TEXT" for everything else — including factual recall of any number (years, ages, quantities, populations, dates), language/grammar fill-in-the-blanks, true/false, match the following, reading comprehension, and any question where the student writes words, phrases, or sentences even if those happen to contain numbers.
- "subtopic_name": the exact subtopic name this question belongs to (must exactly match one of the subtopic names listed in the dynamic block)
- "mark_value": the mark value (number) this question is designed for (must be one of the mark values listed in the dynamic block)
- "question_type_name": the question type name (must exactly match one of the type names listed in QUESTION TYPES in the dynamic block; null only if QUESTION TYPES is unconstrained)
- "question_diagram_svg": an SVG string ONLY if the question stem itself provides a diagram that the student must read or interpret (e.g., "Study the following diagram and answer…", "Based on the figure below…"). This field represents a diagram given TO the student as part of the question. Set to null in all other cases — in particular, NEVER put a diagram here for "draw / label / construct a diagram" questions, because those diagrams belong in the answer, not the question.
- "answer_diagram_svg": an SVG string illustrating the correct answer. Use this whenever the question asks the student to draw, sketch, label, or construct a diagram (e.g., "Draw a well-labelled diagram of…", "Draw the block diagram of…"). The answer_text may say "Refer to the diagram below" but ONLY if you actually populate this field with the SVG — never write that phrase and leave this field null. Set to null only when no diagram is needed in the answer.
- "difficulty_level": the difficulty of this question — must be exactly one of the difficulty values listed in the DIFFICULTY section of the dynamic block.${args.showExamProbability ? `
- "exam_probability": how likely is this specific question's topic and format to appear in the actual board/competitive exam — must be exactly "LOW", "MEDIUM", or "HIGH". Base this SOLELY on the reference material (PYQs and textbook passages) provided in the dynamic block. Rules: "HIGH" only if you can clearly see this subtopic/question pattern repeating across multiple years or appearing frequently in the PYQs provided; "MEDIUM" if the subtopic appears in the reference material but not with strong year-on-year repetition; "LOW" if the subtopic or question format is barely present or absent from the provided reference material. Do NOT guess — if PYQ evidence is thin, default to "LOW". DISTRIBUTION RULE (CRITICAL): across the batch, exam_probability values MUST be a genuine mix of HIGH, MEDIUM, and LOW — do NOT assign the same value to all or most questions. No single value should dominate the batch.` : ""}

MATCH THE FOLLOWING FORMATTING RULE (CRITICAL):
When generating "Match the following" questions, you MUST format the question_text as a markdown table. Use the exact column labels appropriate for the syllabus (e.g. "Colonne A / Colonne B" for French, "Column A / Column B" for English). Column A lists items numbered (i), (ii), (iii)…; Column B lists options labeled (a), (b), (c)…. If the SYLLABUS GUIDELINES require bilingual output, include the English translation in parentheses inside EVERY table cell. Format exactly as:

| Colonne A | Colonne B |
|-----------|-----------|
| (i) Je (I) | (a) serons allé(e)s (we will have gone) |
| (ii) Tu (You) | (b) seront allé(e)s (they will have gone) |
| (iii) Elle (She) | (c) serai allé(e) (I will have gone) |

Never write Column B options as a single run-on sentence. Never mix the two columns into prose.

The answer_text for match the following MUST be an answer-key table showing each correct pair with its mark, e.g.:

| Colonne A | Réponse / Answer |
|-----------|-----------------|
| (i) Je (I) | (c) serai allé(e) — I will have gone → 1 mark |
| (ii) Tu (You) | (e) seras allé(e) — You will have gone → 1 mark |

If bilingual output is required, include the English meaning of each matched pair as shown above. Never list pairs as inline run-on text.

MCQ ANSWER DISTRIBUTION RULE (CRITICAL):
When generating multiple-choice questions, the correct answer MUST be distributed unpredictably across all options (A, B, C, D). Do NOT make the same option the correct answer for consecutive questions. Across a batch, correct answers must be spread roughly evenly — no single option should dominate. Actively vary which option is correct for each question.

MCQ FORMATTING RULE (CRITICAL):
When a question has multiple-choice options (A, B, C, D), you MUST place ALL options inside a fenced code block within question_text. Format exactly as:
\`\`\`
(A) ...
(B) ...
(C) ...
(D) ...
\`\`\`
This ensures options render on separate lines and are clearly readable. Never write options inline as plain text outside a code block.

SVG DIAGRAM RULES (apply whenever generating an SVG field):
1. Use viewBox="0 0 480 320" — do NOT set fixed width/height attributes (use width="100%" instead).
2. Background: transparent (no rect fill on the root <svg>).
3. Colour palette — axes/grid: #6B7280; primary curve: #3B82F6; secondary curve: #EF4444; equilibrium/highlight: #10B981; text labels: #F3F4F6.
4. Always label axes (e.g., "Price (₹)", "Quantity"), key curves (D, S, DD, SS), and intersection points (E, E₁).
5. Use clean, straight or gently curved paths — no jagged lines.
6. Font: font-family="system-ui, sans-serif" font-size="13" for labels; font-size="11" for axis tick values.
7. Keep diagrams minimal and CBSE-standard — do not add decorative elements.
8. Escape any double quotes inside the SVG string using \" so the JSON remains valid.`;

  // ── Dynamic block (fresh per subtopic call) ───────────────────────────────
  const templateSection = args.templates
    ? `CANONICAL TABLE / FORMAT TEMPLATES (retrieved for this subtopic):\n${args.templates}`
    : `CANONICAL TABLE / FORMAT TEMPLATES: None retrieved — use standard ${args.syllabusTitle} board format.`;

  const subtopicList = args.subtopics.map((s, i) => `${i + 1}. ${s.name}`).join("\n");
  const markList     = args.marks.map((m) => `${m.value}`).join(", ");
  const typeSection  = args.types && args.types.length > 0
    ? `QUESTION TYPES (vary across these — do not repeat the same type consecutively): ${args.types.map((t) => t.name).join(", ")}`
    : `QUESTION TYPES: Unconstrained — choose the most appropriate type per question; set question_type_name to null.`;

  const cbLine = args.isCompetencyBased
    ? `COMPETENCY-BASED MODE: YES — the retrieved reference material contains competency-based question examples; use them as style and format templates. Prioritise case-based passages, assertion-reasoning, source-based integrated, and data-interpretation question formats. Avoid direct recall questions.`
    : "";

  const difficultySection = args.difficulties.length === 1
    ? `DIFFICULTY: ${args.difficulties[0].level} (set "difficulty_level" to "${args.difficulties[0].level}" for all questions)`
    : `DIFFICULTY DISTRIBUTION (MANDATORY — distribute exactly as specified, this is a hard constraint):
${args.difficulties.map((d) => `- ${d.level}: ${d.count} question${d.count !== 1 ? "s" : ""} — set "difficulty_level" to "${d.level}"`).join("\n")}
Do NOT deviate from these counts. The total must equal ${args.count}.`;

  const dynamicBlock = `TOTAL QUESTIONS: EXACTLY ${args.count}. This is a hard limit — do not generate more, regardless of how many subtopics, marks, or types are listed.

CHAPTER: ${args.chapterName}
SUBTOPICS (vary across these ${args.subtopics.length} — no need to cover every one):
${subtopicList}

${typeSection}
${difficultySection}
MARKS (vary across these values — no need to cover every one): ${markList}
MODE: ${args.modeName}${args.isCompetencyBased ? `\n${cbLine}` : ""}

${templateSection}

REFERENCE MATERIAL (textbook theory, solved examples, and previous year questions):
${args.context || "No reference material available — use general academic knowledge."}`;

  return { staticBlock, dynamicBlock };
}

// ─── Core generation logic ─────────────────────────────────────────────────────

async function _doGenerate(params: GenerateParams) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not configured");

    // ── 1. Fetch all metadata in parallel ──────────────────────────────────
    const [syllabus, chapter, subtopics, marks, difficultyLevels, mode, syllabusPrompt, syllabusConfig] =
      await Promise.all([
        prisma.syllabus.findUnique({
          where: { id: params.syllabus_id },
          select: {
            id: true, container_slug: true, title: true, supermemory_api_key: true,
            competitive_exam_id: true,
            grade: { select: { name: true } },
          },
        }),
        prisma.chapter.findUnique({
          where: { id: params.chapter_id },
          select: { name: true, unit_id: true },
        }),
        prisma.subtopic.findMany({
          where: { id: { in: params.subtopic_ids } },
          select: { id: true, name: true },
        }),
        prisma.masterMark.findMany({
          where: { id: { in: params.mark_ids } },
          select: { id: true, value: true },
        }),
        prisma.difficultyLevel.findMany({
          where: { id: { in: params.difficulty_level_ids } },
          select: { id: true, level: true },
          orderBy: { id: "asc" },
        }),
        prisma.questionModeRef.findUnique({
          where: { id: params.mode_id },
          select: { name: true },
        }),
        prisma.syllabusPrompt.findFirst({
          where: { syllabus_id: params.syllabus_id, is_active: true },
          select: { prompt_rules: true },
        }),
        prisma.syllabusConfig.findMany({
          where: { syllabus_id: params.syllabus_id },
          select: { key: true, value: true },
        }),
      ]);

    if (!syllabus)                  throw new Error(`Syllabus ${params.syllabus_id} not found`);
    if (!chapter)                   throw new Error(`Chapter ${params.chapter_id} not found`);
    if (!subtopics.length)          throw new Error(`No subtopics found for ids ${params.subtopic_ids.join(",")}`);
    if (!marks.length)              throw new Error(`No marks found for ids ${params.mark_ids.join(",")}`);
    if (!difficultyLevels.length)   throw new Error(`No difficulty levels found for ids ${params.difficulty_level_ids.join(",")}`);
    if (!mode)                      throw new Error(`Mode ${params.mode_id} not found`);

    // Distribute total count evenly across selected difficulties (remainder goes to first buckets)
    // e.g. count=10, 3 difficulties → [4, 3, 3]
    const n = difficultyLevels.length;
    const base = Math.floor(params.count / n);
    const remainder = params.count % n;
    const difficulties = difficultyLevels.map((d, i) => ({
      id:    d.id,
      level: d.level,
      count: base + (i < remainder ? 1 : 0),
    }));

    // Build difficulty level name → id map for DB save (lowercase key)
    const difficultyNameMap = new Map(difficultyLevels.map((d) => [d.level.toLowerCase(), d.id]));

    // Build subtopic name → id map for DB save
    const subtopicNameMap = new Map(subtopics.map((s) => [s.name.toLowerCase(), s.id]));
    // Build mark value → id map for DB save
    const markValueMap = new Map(marks.map((m) => [m.value, m.id]));

    const questionTypes = params.question_type_ids?.length
      ? await prisma.questionType.findMany({
          where: { id: { in: params.question_type_ids } },
          select: { id: true, name: true },
        })
      : null;
    // Build type name → id map for DB save (lowercase key)
    const typeNameMap = questionTypes
      ? new Map(questionTypes.map((t) => [t.name.toLowerCase(), t.id]))
      : null;

    // "Reading, Writing, Grammar" passthrough mode:
    // When this type is selected, generation is unconstrained (Supermemory drives the
    // format), but every saved question is force-tagged with this type's ID.
    const grammarPassthroughType = questionTypes?.find((t) =>
      /reading/i.test(t.name) && /grammar/i.test(t.name)
    ) ?? null;
    // Types passed to the prompt: unconstrained when grammar passthrough is active
    const typesForPrompt = grammarPassthroughType ? null : questionTypes;

    // ── 2. Search Supermemory — three parallel queries ──────────────────────
    const supermemoryKey = syllabus.supermemory_api_key;
    if (!supermemoryKey)
      throw new Error(`Syllabus ${params.syllabus_id} has no Supermemory API key configured`);

    let context   = "";
    let templates = "";
    try {
      const sm = new Supermemory({ apiKey: supermemoryKey });
      const baseOpts = { containerTag: syllabus.container_slug, searchMode: "hybrid" };

      // When an exam track is selected, append the track keyword to every query so
      // Supermemory's semantic search surfaces the right PYQ set (basic/standard)
      // while still returning shared textbook content (same for both tracks).
      const trackKeyword = params.exam_track ? ` ${params.exam_track.toLowerCase()}` : "";
      const cbKeyword    = params.is_competency_based ? " competency based" : "";

      const subtopicNames = subtopics.map((s: any) => s.name).join(" ");
      const typeNames     = questionTypes?.map((t: any) => t.name).join(" ") ?? "";
      const markValues    = marks.map((m: any) => `${m.value} marks`).join(" ");

      // Fire one query per subtopic + one per mark value — all in parallel.
      // Supermemory queries cost zero tokens so there is no reason to batch/limit.
      // Each subtopic query: all selected types + all mark values → surfaces every
      //   kind of PYQ / textbook example relevant to that specific subtopic.
      // Each mark query: all subtopics + all types → surfaces examples of exactly
      //   that mark allocation across the chapter.
      // cbKeyword: when competency-based mode is on, appending "competency based" to
      //   all queries ensures Supermemory's hybrid search surfaces the CB question PDFs.
      const subtopicQueries = subtopics.map((s: any) =>
        (sm.search as any).memories({
          ...baseOpts,
          q:     `${chapter.name} ${s.name} ${typeNames} ${markValues}${trackKeyword}${cbKeyword}`,
          limit: 6,
        })
      );
      const markQueries = marks.map((m: any) =>
        (sm.search as any).memories({
          ...baseOpts,
          q:     `${chapter.name} ${subtopicNames} ${m.value} marks ${typeNames}${trackKeyword}${cbKeyword}`,
          limit: 6,
        })
      );
      const templateQueryPromise = (sm.search as any).memories({
        ...baseOpts,
        q:     `${chapter.name} ${subtopicNames} format table${cbKeyword}`,
        limit: 4,
      });

      const [subtopicResults, markResults, templateRes] = await Promise.all([
        Promise.all(subtopicQueries),
        Promise.all(markQueries),
        templateQueryPromise,
      ]);

      const extractChunks = (res: any) =>
        (res.results ?? []).map((r: any) => r.memory ?? r.chunk ?? "").filter(Boolean);

      const allContentChunks = [
        ...subtopicResults.flatMap(extractChunks),
        ...markResults.flatMap(extractChunks),
      ];
      const templateChunks = extractChunks(templateRes);

      // Deduplicate — multiple queries will surface overlapping chunks
      const seen = new Set<string>();
      const deduped = allContentChunks.filter((c) => {
        if (seen.has(c)) return false;
        seen.add(c);
        return true;
      });

      context   = deduped.join("\n\n---\n\n");
      templates = templateChunks.join("\n\n");
    } catch {
      // Supermemory search failure is non-fatal — proceed without context
    }

    // ── 3. Build prompt ────────────────────────────────────────────────────
    const kvBlock    = syllabusConfig.length
      ? syllabusConfig.map((c) => `${c.key}: ${c.value}`).join("\n")
      : "None specified";
    const guidelines = syllabusPrompt?.prompt_rules
      ?? "Follow standard academic question-writing guidelines.";

    const gradeName = syllabus.grade?.name ?? "";
    const showExamProbability =
      gradeName === "Class 10" ||
      gradeName === "Class 12" ||
      syllabus.competitive_exam_id !== null;

    const { staticBlock, dynamicBlock } = buildSystemPrompt({
      syllabusTitle:       syllabus.title,
      chapterName:         chapter.name,
      subtopics,
      marks,
      types:               typesForPrompt,
      difficulties,
      modeName:            mode.name,
      count:               params.count,
      kvBlock,
      guidelines,
      context,
      templates,
      showExamProbability,
      isCompetencyBased:   params.is_competency_based ?? false,
    });

    // ── 4. Call Claude (with prompt caching on the static syllabus block) ───
    // Use streaming to avoid the SDK's 10-minute non-streaming timeout.
    // AbortSignal at 270 s — just under Nginx's proxy_read_timeout (300 s) —
    // ensures the client always gets a proper JSON error instead of a
    // dropped connection that the browser misreports as CORS.
    const abort  = AbortSignal.timeout(270_000);
    const claude = new Anthropic({ apiKey });
    const response = await claude.messages.stream(
      {
        model:      "claude-opus-4-6",
        max_tokens: 32000,
        system: [
          // Prompt caching disabled — generating one-off questions per syllabus,
          // so the cache is never reused. Re-enable (add cache_control below) when
          // generating at scale for the same syllabus in a session.
          // { type: "text", text: staticBlock, cache_control: { type: "ephemeral", ttl: "1h" } },
          { type: "text", text: staticBlock },
          { type: "text", text: dynamicBlock },
        ],
        messages: [{ role: "user", content: `Generate EXACTLY ${params.count} unique, high-quality exam questions as a JSON array. The array must contain exactly ${params.count} elements — no more, no fewer.` }],
      },
      { signal: abort },
    ).finalMessage();

    const rawText     = response.content[0]?.type === "text" ? response.content[0].text : "";
    const inputTokens = (response.usage.cache_read_input_tokens ?? 0)
                      + (response.usage.cache_creation_input_tokens ?? 0)
                      + response.usage.input_tokens;
    const outputTokens = response.usage.output_tokens;

    // ── 5. Parse JSON response ─────────────────────────────────────────────
    let generatedQuestions: GeneratedQuestion[];
    try {
      // Extract the JSON array regardless of surrounding markdown fences or text
      const match = rawText.match(/\[[\s\S]*\]/);
      if (!match) throw new Error("No JSON array found");
      generatedQuestions = JSON.parse(match[0]);
      if (!Array.isArray(generatedQuestions)) throw new Error("Response is not an array");
      // Hard cap — guard against Claude over-generating despite instructions
      if (generatedQuestions.length > params.count) {
        generatedQuestions = generatedQuestions.slice(0, params.count);
      }
    } catch (parseErr) {
      console.error("[QuestionGenerator] JSON parse failed:", parseErr);
      console.error("[QuestionGenerator] stop_reason:", response.stop_reason);
      console.error("[QuestionGenerator] raw length:", rawText.length);
      console.error("[QuestionGenerator] raw tail (last 500):", rawText.slice(-500));
      throw new Error(`Claude returned invalid JSON. stop_reason=${response.stop_reason} Raw: ${rawText.slice(0, 300)}`);
    }

    // ── 6. Create GenerationBatch ──────────────────────────────────────────
    const batch = await prisma.generationBatch.create({
      data: {
        syllabus_id:         params.syllabus_id,
        unit_id:             chapter.unit_id,
        chapter_id:          params.chapter_id,
        subtopic_id:         subtopics[0].id,   // primary subtopic for batch record
        mark_id:             marks[0].id,        // primary mark for batch record
        question_type_id:    questionTypes?.[0]?.id ?? null,
        difficulty_level_id: difficulties[0].id,
        mode_id:             params.mode_id,
        input_tokens:        inputTokens,
        output_tokens:       outputTokens,
      },
    });

    // ── 7. Bulk insert Questions (pending approval) ────────────────────────
    // Map each question's subtopic_name back to its DB id (falls back to first selected subtopic).
    // Map each question's mark_value back to its DB id (falls back to first selected mark).
    // Map each question's question_type_name back to its DB id (falls back to first selected type).
    const created = await prisma.$transaction(
      generatedQuestions.map((q) => {
        const subtopicId =
          subtopicNameMap.get(q.subtopic_name?.toLowerCase() ?? "") ?? subtopics[0].id;
        const markId =
          markValueMap.get(q.mark_value) ?? marks[0].id;
        const typeId = grammarPassthroughType
          ? grammarPassthroughType.id
          : typeNameMap
          ? (typeNameMap.get(q.question_type_name?.toLowerCase() ?? "") ?? questionTypes![0].id)
          : null;
        return prisma.question.create({
          data: {
            syllabus_id:          params.syllabus_id,
            chapter_id:           params.chapter_id,
            subtopic_id:          subtopicId,
            generation_batch_id:  batch.id,
            question_type_id:     typeId,
            mark_id:              markId,
            difficulty_level_id:  difficultyNameMap.get(q.difficulty_level?.toLowerCase() ?? "") ?? difficulties[0].id,
            mode_id:              params.mode_id,
            question_text:        q.question_text ?? "",
            answer_text:          q.answer_text ?? "",
            quiz_question:        q.quiz_question ?? q.question_text ?? "",
            quiz_expected_answer: q.quiz_expected_answer ?? q.answer_text ?? "",
            evaluation_type:      q.evaluation_type === "NUMERIC" ? "NUMERIC" : "TEXT",
            exam_track:           params.exam_track ?? null,
            exam_probability:     showExamProbability && (q.exam_probability === "LOW" || q.exam_probability === "MEDIUM" || q.exam_probability === "HIGH")
                                    ? q.exam_probability
                                    : null,
            question_image_url:   q.question_diagram_svg ?? null,
            answer_image_url:     q.answer_diagram_svg ?? null,
            is_competency_based:  params.is_competency_based ?? false,
            is_approved:          false,
            is_active:            false,
          },
        });
      })
    );

    // Clear question list caches so newly generated questions are visible after approval.
    await cacheDelPattern("q:*");

    return { batch_id: batch.id, questions: created };
}

// ─── Service ──────────────────────────────────────────────────────────────────

// Prevent two simultaneous generation requests — each buffers large Claude
// output (32k tokens + SVG data) which can exhaust VPS RAM simultaneously.
let _generationInProgress = false;

export const questionGeneratorService = {
  async generate(params: GenerateParams) {
    if (_generationInProgress) {
      throw new Error("A generation is already in progress. Please wait for it to complete before starting another.");
    }
    _generationInProgress = true;
    try {
      return await _doGenerate(params);
    } finally {
      _generationInProgress = false;
    }
  },

  // Fetch pending (unapproved) questions for a batch
  getPendingQuestions: (batch_id: number) =>
    prisma.question.findMany({
      where:   { generation_batch_id: batch_id, is_approved: false },
      orderBy: { id: "asc" },
      include: {
        chapter:          { select: { name: true } },
        subtopic:         { select: { name: true } },
        mark:             { select: { value: true } },
        difficulty_level: { select: { level: true } },
        mode:             { select: { name: true } },
        question_type:    { select: { name: true } },
      },
    }),

  approveQuestion: (id: number) =>
    prisma.question.update({ where: { id }, data: { is_approved: true, is_active: true } }),

  rejectQuestion: (id: number) =>
    prisma.question.update({ where: { id }, data: { is_active: false } }),
};
