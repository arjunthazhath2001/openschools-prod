import { prisma } from "@repo/database";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import Anthropic from "@anthropic-ai/sdk";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const PEXELS_API_KEY = process.env.PEXELS_API_KEY ?? "";

// ElevenLabs TTS — best-in-class voice quality.
// Supports multiple API keys: ELEVENLABS_API_KEY, ELEVENLABS_API_KEY_2, ELEVENLABS_API_KEY_3, …
// When a key is exhausted (429 / quota error), the next key is tried automatically.
const ELEVENLABS_VOICE_ID = process.env.ELEVENLABS_VOICE_ID ?? "6F5Zhi321D3Oq7v1oNT4";

// Collect all keys defined in env (ELEVENLABS_API_KEY, ELEVENLABS_API_KEY_2, …)
const elevenLabsKeys: string[] = [
  process.env.ELEVENLABS_API_KEY,
  ...Array.from({ length: 10 }, (_, i) => process.env[`ELEVENLABS_API_KEY_${i + 2}`]),
].filter((k): k is string => !!k);

if (elevenLabsKeys.length === 0) throw new Error("No ELEVENLABS_API_KEY defined in environment");

// Index of the currently active key — advances when a key is exhausted
let elevenLabsKeyIndex = 0;

function currentElevenLabsClient() {
  return new ElevenLabsClient({ apiKey: elevenLabsKeys[elevenLabsKeyIndex]! });
}

async function generateAndSaveAudio(text: string): Promise<string> {
  if (process.env.NODE_ENV === "development") console.log(`[audio] generating: "${text.slice(0, 60)}"`);

  // Do NOT reset elevenLabsKeyIndex — stay on whichever key is currently active.
  // Each time a key is exhausted (429/401) we permanently advance to the next one,
  // so all keys get used in turn rather than key 1 bearing all load.
  let lastError: unknown;
  for (let attempt = 0; attempt < elevenLabsKeys.length; attempt++) {
    try {
      const audioStream = await currentElevenLabsClient().textToSpeech.convert(ELEVENLABS_VOICE_ID, {
        text,
        modelId: "eleven_turbo_v2_5",
        outputFormat: "mp3_44100_128",
      });

      const filename = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.mp3`;
      const audioDir = path.join(process.cwd(), "public", "audio", "quiz");
      await fs.mkdir(audioDir, { recursive: true });
      const filePath = path.join(audioDir, filename);

      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) chunks.push(Buffer.from(chunk));
      await fs.writeFile(filePath, Buffer.concat(chunks));

      const baseUrl = process.env.API_BASE_URL ?? "http://localhost:5000";
      return `${baseUrl}/audio/quiz/${filename}`;
    } catch (err: any) {
      lastError = err;
      const status = err?.statusCode ?? err?.status ?? 0;
      // 429 = quota/rate limit, 401 = invalid/exhausted key — permanently advance to next key
      if (status === 429 || status === 401) {
        console.error(`[audio] Key ${elevenLabsKeyIndex + 1} exhausted (HTTP ${status}) — switching to next key`);
        elevenLabsKeyIndex++;
        if (elevenLabsKeyIndex >= elevenLabsKeys.length) {
          throw new Error(`All ${elevenLabsKeys.length} ElevenLabs key(s) exhausted. Add more keys to .env.`);
        }
        console.error(`[audio] Now using key ${elevenLabsKeyIndex + 1} of ${elevenLabsKeys.length}`);
      } else {
        throw err; // non-quota error — bubble up immediately
      }
    }
  }
  throw lastError;
}

// Uses Wikipedia's search API so fuzzy / slightly-off names still find the right page.
// Flow: search by subject name → get canonical page title → fetch thumbnail via pageimages.
async function fetchWikipediaImage(subject: string): Promise<string | null> {
  const UA = "OpenSchools-Quiz/1.0 (arjun@openschools.space)";
  try {
    // Step 1: search to get the canonical Wikipedia page title
    const searchUrl =
      `https://en.wikipedia.org/w/api.php?action=query&list=search` +
      `&srsearch=${encodeURIComponent(subject)}&srlimit=1&srprop=&format=json&origin=*`;
    const searchRes = await fetch(searchUrl, { headers: { "User-Agent": UA } });
    if (!searchRes.ok) return null;
    const searchData = await searchRes.json() as {
      query?: { search?: { title: string }[] };
    };
    const pageTitle = searchData.query?.search?.[0]?.title;
    if (!pageTitle) return null;

    // Step 2: fetch thumbnail using the exact canonical title
    const imgUrl =
      `https://en.wikipedia.org/w/api.php?action=query` +
      `&titles=${encodeURIComponent(pageTitle)}&prop=pageimages&pithumbsize=400&format=json&origin=*`;
    const imgRes = await fetch(imgUrl, { headers: { "User-Agent": UA } });
    if (!imgRes.ok) return null;
    const imgData = await imgRes.json() as {
      query?: { pages?: Record<string, { thumbnail?: { source: string } }> };
    };
    const pages = imgData.query?.pages ?? {};
    const page = Object.values(pages)[0];
    return page?.thumbnail?.source ?? null;
  } catch {
    return null;
  }
}

// Searches Wikimedia Commons (the media repository) by scene description.
// Returns a real photograph — far more reliable than Wikipedia article thumbnails.
async function fetchWikimediaCommonsImage(subject: string): Promise<string | null> {
  const UA = "OpenSchools-Quiz/1.0 (arjun@openschools.space)";
  try {
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query` +
      `&generator=search&gsrsearch=${encodeURIComponent(subject)}&gsrlimit=10` +
      `&gsrnamespace=6` + // namespace 6 = File:
      `&prop=imageinfo&iiprop=url|mime&iiurlwidth=500` +
      `&format=json&origin=*`;
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    const data = await res.json() as {
      query?: { pages?: Record<string, { imageinfo?: { thumburl: string; mime: string }[] }> };
    };
    const pages = data.query?.pages ?? {};
    // Only JPEG/PNG — skip SVG, OGG, PDF, WebP, etc.
    const candidates = Object.values(pages).filter((p) => {
      const mime = p.imageinfo?.[0]?.mime ?? "";
      return mime === "image/jpeg" || mime === "image/png";
    });
    return candidates[0]?.imageinfo?.[0]?.thumburl ?? null;
  } catch {
    return null;
  }
}

async function fetchPexelsImages(query: string, count: number): Promise<string[]> {
  if (!PEXELS_API_KEY) return [];
  try {
    const res = await fetch(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=${count}&page=1`,
      { headers: { Authorization: PEXELS_API_KEY } }
    );
    if (!res.ok) return [];
    const data = await res.json() as { photos: { src: { large: string } }[] };
    return data.photos.map((p) => p.src.large);
  } catch {
    return [];
  }
}

// Wikipedia first (brands/celebs), then Wikimedia Commons, then Pexels as last resort
async function fetchImagesForNiche(niche: string, count: number): Promise<string[]> {
  const wikiImage = await fetchWikipediaImage(niche);
  if (wikiImage) return Array(count).fill(wikiImage);
  const commonsImage = await fetchWikimediaCommonsImage(niche);
  if (commonsImage) return Array(count).fill(commonsImage);
  return fetchPexelsImages(niche, count);
}

// ── In-memory buzz winner cache ────────────────────────────────────────────
// Populated by quiz.ws.ts after the background DB write completes.
// Keyed by questionId. Eliminates the ~600ms findFirst query in markResultByQuestion.
interface BuzzWinnerSnapshot {
  id: number;
  question_id: number;
  contestant_id: number;
  is_winner: true;
  delta_ms: number;
  contestant: { id: number; show_id: number; name: string; side: string; score: number };
  question: { correct_index: number } | null;
}
const _buzzWinnerCache = new Map<number, BuzzWinnerSnapshot>();

export function cacheBuzzWinner(questionId: number, entry: BuzzWinnerSnapshot) {
  _buzzWinnerCache.set(questionId, entry);
}
export function evictBuzzWinner(questionId: number) {
  _buzzWinnerCache.delete(questionId);
}

export const quizService = {
  async createShow(title: string) {
    return prisma.quizShow.create({ data: { title } });
  },

  async getShow(showId: number) {
    return prisma.quizShow.findUnique({
      where: { id: showId },
      include: {
        contestants: {
          select: { id: true, name: true, username: true, plain_password: true, side: true, score: true },
          orderBy: { side: "asc" },
        },
        questions: { orderBy: { order_index: "asc" } },
      },
    });
  },

  async listShows() {
    const shows = await prisma.quizShow.findMany({
      orderBy: { id: "asc" },
      include: {
        contestants: { select: { id: true, name: true, side: true, score: true } },
        questions: { select: { audio_url: true } },
        _count: { select: { questions: true } },
      },
    });
    return shows.map((s) => ({
      ...s,
      audio_ready:
        s.questions.length > 0 &&
        s.questions.every((q) => !!q.audio_url) &&
        !!s.hook_audio_url,
    }));
  },

  async endShow(showId: number) {
    return prisma.quizShow.update({ where: { id: showId }, data: { status: "FINISHED" } });
  },

  async saveVideoPath(showId: number, videoPath: string) {
    return prisma.quizShow.update({ where: { id: showId }, data: { video_path: videoPath } });
  },

  async updateTitle(showId: number, title: string) {
    return prisma.quizShow.update({ where: { id: showId }, data: { title } });
  },

  async updateHook(showId: number, hook: string) {
    // Regenerate hook audio with new text — let errors propagate so the caller knows if it failed
    const hookAudioUrl = await generateAndSaveAudio(hook);
    return prisma.quizShow.update({
      where: { id: showId },
      data: { hook, hook_audio_url: hookAudioUrl },
    });
  },

  async createContestant(
    showId: number,
    name: string,
    username: string,
    password: string,
    side: "LEFT" | "RIGHT"
  ) {
    const password_hash = await bcrypt.hash(password, 10);
    return prisma.quizContestant.create({
      data: { show_id: showId, name, username, password_hash, plain_password: password, side },
      select: { id: true, name: true, username: true, side: true },
    });
  },

  async updateContestantName(contestantId: number, name: string) {
    return prisma.quizContestant.update({
      where: { id: contestantId },
      data: { name },
      select: { id: true, name: true, username: true, plain_password: true, side: true, score: true },
    });
  },

  async updateContestantCredentials(contestantId: number, username: string, password: string) {
    const password_hash = await bcrypt.hash(password, 10);
    return prisma.quizContestant.update({
      where: { id: contestantId },
      data: { username, password_hash, plain_password: password },
      select: { id: true, name: true, username: true, plain_password: true, side: true, score: true },
    });
  },

  async loginContestant(showId: number, username: string, password: string) {
    const contestant = await prisma.quizContestant.findFirst({
      where: { show_id: showId, username },
    });
    if (!contestant) return null;
    const ok = await bcrypt.compare(password, contestant.password_hash);
    if (!ok) return null;
    const session_token = crypto.randomUUID();
    await prisma.quizContestant.update({ where: { id: contestant.id }, data: { session_token } });
    return {
      id: contestant.id,
      name: contestant.name,
      side: contestant.side,
      show_id: contestant.show_id,
      session_token,
    };
  },

  async getContestantByToken(sessionToken: string) {
    return prisma.quizContestant.findFirst({
      where: { session_token: sessionToken },
      select: { id: true, name: true, side: true, show_id: true },
    });
  },

  async generateQuestions(
    showId: number,
    genre: string,
    count: number,
    topicHint?: string,
    niche?: string,
    isImageBased?: boolean
  ) {
    // Hard guardrail: a show must never exceed 5 questions.
    const existingCount = await prisma.quizQuestion.count({ where: { show_id: showId } });
    if (existingCount >= 5) {
      throw new Error(`Show ${showId} already has ${existingCount} questions. Maximum is 5.`);
    }

    const genreLabel = genre.replace(/_/g, " ").toLowerCase();

    let hook: string | null = null;
    let parsed: { question_text: string; options: string[]; correct_index: number; image_subject?: string }[];
    let tokenUsage = { input: 0, output: 0 };

    if (niche) {
      // ── Reel mode: curiosity-triggering questions + hook ──────────────────
      const topicLine = topicHint ? ` Focus specifically on: ${topicHint}.` : "";
      const imageMode = isImageBased
        ? "ALL questions must be visual identification: show a famous person/animal/object and ask the viewer to identify it. The image_subject must be the exact person/thing being identified."
        : `Do NOT include image_subject. Images are handled separately. NEVER write visual identification questions like "Who is this person?" or "What is shown here?" — all questions must be pure fact-based trivia.`;

      const reelPrompt = `You write questions for a short-form video quiz (Instagram Reels / TikTok) targeting "${niche}".

TASK: Generate exactly ${count} multiple-choice questions and a hook line.${topicLine}

HOOK: Write ONE hook. STRICT LIMIT: 5 to 6 words MAX — count them, no exceptions. Must be extremely catchy and stop the scroll instantly.

CRITICAL HOOK RULE — READ THIS FIRST:
If the quiz topic is a specific person, brand, movie, show, or named entity (e.g. "Virat Kohli", "Coca-Cola", "Shah Rukh Khan", "Elon Musk", "Narendra Modi"), you MUST include their actual name or a clear short form of it in the hook. NEVER write a generic hook like "Real fans get all five" without the name. The viewer must immediately know WHO or WHAT this quiz is about.

GOOD HOOK EXAMPLES for named topics (inspiration only — do NOT copy these):
- Topic "Virat Kohli" → "Real Kohli fans ace this"
- Topic "Elon Musk" → "Only true Musk fans know"
- Topic "Coca-Cola" → "Real Coke fans ace this"
- Topic "Shah Rukh Khan" → "Real SRK fans know this"
- Topic "Narendra Modi" → "Real Modi fans ace this"
- Topic "Sachin Tendulkar" → "Real Sachin fans get 5/5"
- Topic "Mahatma Gandhi" → "Real Gandhi fans know all"
- Topic "McDonald's" → "Real McDonald's fans ace this"

GENERIC hook examples (use ONLY when topic is a broad theme, NOT a named entity):
"Only experts ace this quiz"
"Your score will surprise you"
"Can you beat 1% today?"
"Most people fail question 3"
"You think you know this?"
"99% miss the last one"
"Score 5/5 or stay quiet"
"Your friends can't beat this"

STRICT RULES:
- 5 to 6 words ONLY — count every word before finalising
- Named entity topics → MUST include the name in the hook. No exceptions.
- Never write "Real fans get all five" without specifying whose fans
- Vary the style — challenge, ego, curiosity, identity, or social pressure
- Make it feel personal and urgent — the viewer must feel compelled to answer

QUESTION RULES (strictly follow these):
- FACTS ONLY: Every question must be based on a real, verifiable, widely-accepted fact. The answer must be something anyone can look up and confirm — a specific number, name, place, or event. No subjective questions. No "research suggests" vagueness.
- FORBIDDEN question types (reject these ideas immediately): "How often do X...?", "How long does Y last?", "How many times do couples...?", "Which sense fades...?" — these are subjective/unmeasurable and UNACCEPTABLE. If an answer could vary by person, culture, or situation, skip it.
- Every question must trigger a "wait, WHAT?!" reaction — but the answer must be a confirmed, real fact
- The correct answer should feel surprising or counterintuitive, but still verifiably true
- NOT too easy (boring) and NOT too obscure — sweet spot: feels familiar but answer shocks
- LANGUAGE: Write like you're talking to a 6th grader. Simple, everyday words only. No complex vocabulary.
- QUESTION STYLE: Use Who / What / How much / Which / Where style questions only. Direct and punchy.
- MAX 6 WORDS per question text (strict — count them)
- EXACTLY 4 options per question. Options: single words or short phrases (max 3 words)
- NEVER true/false. Always 4 distinct options
- Wrong options must be plausible — same category as correct answer
- NO repeated questions, NO duplicate options within a question

STYLE EXAMPLES — copy this exact vibe of curiosity + surprise:
{"question_text":"What is the only organ that cannot get cancer?","options":["Liver","Heart","Kidney","Stomach"],"correct_index":1}
{"question_text":"Which animal cannot sleep?","options":["Shark","Bullfrog","Dolphin","Horse"],"correct_index":1}
{"question_text":"What part of the body heals the fastest?","options":["Lips","Eye","Tongue","Fingertip"],"correct_index":2}
{"question_text":"How many days can you survive without pooping?","options":["3 days","5 days","7 days","14 days"],"correct_index":2}
{"question_text":"Which body part never grows after birth?","options":["Nose","Ears","Eyes","Feet"],"correct_index":2}
{"question_text":"What was the old name of Japan?","options":["Daegu","Nippon","Cathay","Siam"],"correct_index":1}
{"question_text":"In which country is there no night in summer?","options":["Canada","Russia","Finland","Iceland"],"correct_index":2}

IMAGE RULE: ${imageMode}

Return ONLY valid JSON (no markdown, no extra text):
{
  "hook": "<your chosen hook line>",
  "questions": [
    {
      "question_text": "...",
      "options": ["A","B","C","D"],
      "correct_index": 0
    }
  ]
}`;

      const msg = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 1500,
        messages: [{ role: "user", content: reelPrompt }],
      });

      tokenUsage = {
        input: (msg.usage.cache_read_input_tokens ?? 0) + (msg.usage.cache_creation_input_tokens ?? 0) + msg.usage.input_tokens,
        output: msg.usage.output_tokens,
      };
      const raw = (msg.content[0] as { type: string; text: string }).text.trim();
      const jsonStart = raw.indexOf("{");
      const jsonEnd = raw.lastIndexOf("}") + 1;
      const result = JSON.parse(raw.slice(jsonStart, jsonEnd)) as {
        hook: string;
        questions: { question_text: string; options: string[]; correct_index: number; image_subject?: string }[];
      };
      hook = result.hook;
      parsed = result.questions;
    } else {
      // ── Legacy mode: existing stream-widget prompt ─────────────────────────
      const topicLine = topicHint ? `Focus area: ${topicHint}.` : "";
      const easyCount = Math.max(1, count - 2);

      const prompt = `You are writing questions for a live quiz show on-screen. Generate exactly ${count} multiple-choice questions about ${genreLabel}. ${topicLine}

DIFFICULTY SPLIT:
- Questions 1 to ${easyCount}: EASY-TO-MEDIUM. General audience should have a fair chance. Common knowledge, popular facts — BUT STILL TRICKY. Wrong options must tempt people to second-guess.
- Questions ${easyCount + 1} to ${count}: MEDIUM. Not too easy, not too hard — a reasonably aware person should have a fighting chance. Avoid obscure trivia; focus on facts that are known but not obvious.

IMAGES — mandatory for every question:
Every question MUST include "image_subject" — a Wikipedia search term used to fetch a thematic image. Follow these rules strictly:

TYPE A — Visual identification (exactly ONE question in the set):
- One of questions 1 to ${easyCount} must ask the viewer to identify a well-known person from their photo.
- "question_text" must be a short visual prompt like "Who is this world leader?" (max 6 words).
- "image_subject" must be that person's full name (e.g. "Benjamin Netanyahu").
- The correct option must be their surname (single word).

TYPE B — All other questions (every remaining question):
- "image_subject" must be a Wikipedia search term for a THEMATIC / ATMOSPHERIC image related to the topic or event — NOT the answer itself and NOT any of the 4 options.
- The image must give visual context about the setting, event, or concept WITHOUT revealing or hinting at the correct answer.
- FORBIDDEN: using any of the 4 answer options as the image_subject, or any synonym/translation of them.

RULES FOR ALL QUESTIONS:
1. Question text: maximum 20 words.
2. Options: EXACTLY 4, each a SINGLE WORD only (e.g. "Paris", "1947", "Messi"). No phrases.
3. Wrong options must be plausible — same category as the correct answer.
4. correct_index: 0-based index of the correct option.
5. No repeated questions or duplicate words within one question's options.
6. Return ONLY a valid JSON array — no markdown, no text outside the JSON.

Output format:
[{"question_text":"...","image_subject":"...","options":["A","B","C","D"],"correct_index":0}]`;

      const message = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        messages: [{ role: "user", content: prompt }],
      });

      tokenUsage = {
        input: (message.usage.cache_read_input_tokens ?? 0) + (message.usage.cache_creation_input_tokens ?? 0) + message.usage.input_tokens,
        output: message.usage.output_tokens,
      };
      const raw = (message.content[0] as { type: string; text: string }).text.trim();
      const jsonStart = raw.indexOf("[");
      const jsonEnd = raw.lastIndexOf("]") + 1;
      parsed = JSON.parse(raw.slice(jsonStart, jsonEnd));
    }

    // Fetch images in parallel:
    // - Niche/reel mode → Wikimedia Commons (real scene photos, large pool, always finds something)
    // - Legacy mode     → Wikipedia article thumbnails (factual/encyclopedic)
    const withImages = await Promise.all(
      parsed.map(async (q) => ({
        ...q,
        image_url: q.image_subject
          ? (niche
              ? await fetchWikimediaCommonsImage(q.image_subject)
              : await fetchWikipediaImage(q.image_subject))
          : null,
      }))
    );

    // Server-side shuffle: randomise correct answer position
    const shuffled = withImages.map((q) => {
      const correctWord = q.options[q.correct_index]!;
      const newIndex = Math.floor(Math.random() * 4);
      const wrongs = q.options.filter((_, i) => i !== q.correct_index);
      const newOptions: string[] = [];
      let w = 0;
      for (let i = 0; i < 4; i++) {
        newOptions.push(i === newIndex ? correctWord : wrongs[w++]!);
      }
      return {
        question_text: q.question_text,
        options: newOptions,
        correct_index: newIndex,
        image_url: q.image_url ?? null,
      };
    });

    // Save hook + generate hook audio immediately (questions get audio on activate)
    // Only update title/niche/hook when the show is fresh (no existing questions) —
    // appending to a show that already has questions must never overwrite the show identity.
    if (niche && hook && existingCount === 0) {
      const hookAudioUrl = await generateAndSaveAudio(hook).catch(() => null);
      await prisma.quizShow.update({
        where: { id: showId },
        data: {
          title: `${niche} Quiz`,
          hook,
          hook_audio_url: hookAudioUrl,
          niche,
          is_image_based: isImageBased ?? false,
        },
      });
    }

    const existing = await prisma.quizQuestion.findFirst({
      where: { show_id: showId },
      orderBy: { order_index: "desc" },
      select: { order_index: true },
    });
    let nextIndex = (existing?.order_index ?? -1) + 1;

    const questions = await prisma.$transaction(
      shuffled.map((q) =>
        prisma.quizQuestion.create({
          data: {
            show_id: showId,
            order_index: nextIndex++,
            genre: genre as any,
            question_text: q.question_text,
            options: q.options,
            correct_index: q.correct_index,
            image_url: q.image_url,
          },
        })
      )
    );

    // Fetch unique Pexels images for all questions in one API call
    if (niche) {
      const missing = questions.filter((q) => !q.image_url);
      if (missing.length > 0) {
        const images = await fetchImagesForNiche(niche, missing.length);
        for (let i = 0; i < missing.length; i++) {
          if (images[i]) {
            await prisma.quizQuestion.update({ where: { id: missing[i]!.id }, data: { image_url: images[i] } });
          }
        }
      }
    }

    return { questions, tokens: tokenUsage };
  },

  async generateAudioForShow(showId: number) {
    const show = await prisma.quizShow.findUniqueOrThrow({
      where: { id: showId },
      include: { questions: { orderBy: { order_index: "asc" } } },
    });

    // Sequential (not parallel) so key rotation works correctly —
    // parallel Promise.all caused a race where multiple simultaneous 429s
    // all incremented the key index at once, skipping keys.

    // Hook audio
    if (show.hook) {
      try {
        const url = await generateAndSaveAudio(show.hook);
        await prisma.quizShow.update({ where: { id: showId }, data: { hook_audio_url: url } });
      } catch (e) {
        console.error("[audio] hook failed:", e);
      }
    }

    // Question audio
    for (const q of show.questions) {
      const spokenText = `Question ${q.order_index + 1}. ${q.question_text}`;
      try {
        const url = await generateAndSaveAudio(spokenText);
        await prisma.quizQuestion.update({ where: { id: q.id }, data: { audio_url: url } });
      } catch (e) {
        console.error(`[audio] Q${q.order_index + 1} failed:`, e);
      }
    }

    return prisma.quizShow.findUniqueOrThrow({
      where: { id: showId },
      include: { questions: { orderBy: { order_index: "asc" } } },
    });
  },

  async replaceAllQuestions(showId: number) {
    const show = await prisma.quizShow.findUniqueOrThrow({
      where: { id: showId },
      include: { questions: { select: { id: true } } },
    });

    if (!show.niche) {
      throw new Error("Show has no niche — cannot auto-replace all questions");
    }

    // Delete all existing questions and their buzzes
    const questionIds = show.questions.map((q) => q.id);
    if (questionIds.length > 0) {
      await prisma.quizBuzz.deleteMany({ where: { question_id: { in: questionIds } } });
      await prisma.quizQuestion.deleteMany({ where: { show_id: showId } });
    }

    // existingCount is now 0 → generateQuestions will also refresh hook + hook audio
    await quizService.generateQuestions(showId, "GENERAL_KNOWLEDGE", 5, undefined, show.niche, show.is_image_based);

    // Generate audio for all 5 new questions + hook
    return quizService.generateAudioForShow(showId);
  },

  async deleteShow(showId: number) {
    const questions = await prisma.quizQuestion.findMany({ where: { show_id: showId }, select: { id: true } });
    const questionIds = questions.map((q) => q.id);
    if (questionIds.length > 0) {
      await prisma.quizBuzz.deleteMany({ where: { question_id: { in: questionIds } } });
    }
    await prisma.quizQuestion.deleteMany({ where: { show_id: showId } });
    await prisma.quizContestant.deleteMany({ where: { show_id: showId } });
    return prisma.quizShow.delete({ where: { id: showId } });
  },

  async moveShowToMonth(showId: number, month: number) {
    return prisma.quizShow.update({ where: { id: showId }, data: { month_group: month } });
  },

  async deleteQuestion(questionId: number) {
    // Delete child buzzes first to satisfy FK constraint
    await prisma.quizBuzz.deleteMany({ where: { question_id: questionId } });
    return prisma.quizQuestion.delete({ where: { id: questionId } });
  },

  async replaceQuestion(showId: number, questionId: number) {
    // Fetch the question being replaced and show data (including other questions for context)
    const oldQ = await prisma.quizQuestion.findUniqueOrThrow({ where: { id: questionId } });
    const { order_index, genre } = oldQ;

    const show = await prisma.quizShow.findUniqueOrThrow({
      where: { id: showId },
      include: { questions: { orderBy: { order_index: "asc" } } },
    });

    console.error(`[replace] showId=${showId} questionId=${questionId} order_index=${order_index}`);
    console.error(`[replace] show.title="${show.title}" show.niche="${show.niche}" show.is_image_based=${show.is_image_based}`);

    // Build dedup context from the questions that will remain
    const otherQuestions = show.questions.filter((q) => q.id !== questionId);
    const contextLines = otherQuestions
      .map((q) => `- Q${q.order_index + 1}: ${q.question_text}`)
      .join("\n");

    console.error(`[replace] context questions:\n${contextLines || "(none)"}`);

    // Delete old question and its buzzes
    await prisma.quizBuzz.deleteMany({ where: { question_id: questionId } });
    await prisma.quizQuestion.delete({ where: { id: questionId } });

    // Generate 1 replacement question
    let newParsed: { question_text: string; options: string[]; correct_index: number; image_subject?: string };

    if (show.niche) {
      const imageMode = show.is_image_based
        ? "This is a visual identification question: show a famous person/animal/object and ask the viewer to identify it. The image_subject must be the exact person/thing being identified."
        : `Do NOT include image_subject. NEVER write visual identification questions — all questions must be pure fact-based trivia.`;
      const contextNote = contextLines
        ? `\nThe quiz already has these questions:\n${contextLines}\n\nThese specific facts have already been used. Your job is to find ONE different specific fact about the same subject that has NOT been covered above. There are hundreds of interesting facts — think about: where they were born, their family, their companies and products, specific business deals, properties they own, education, early career, controversies, records they hold, daily habits, little-known trivia, events in their life. Pick one surprising fact that is DIFFERENT from everything listed above.\n`
        : "";

      const prompt = `You write questions for a short-form video quiz (Instagram Reels / TikTok) targeting "${show.niche}".
${contextNote}
TASK: Generate exactly 1 replacement multiple-choice question about a DIFFERENT specific fact (not covered above).

QUESTION RULES (strictly follow these):
- FACTS ONLY: Every question must be based on a real, verifiable, widely-accepted fact. The answer must be something anyone can look up and confirm — a specific number, name, place, or event. No subjective questions. No "research suggests" vagueness.
- FORBIDDEN question types: "How often do X...?", "How long does Y last?", "How many times...?" — subjective/unmeasurable. If an answer could vary by person, culture, or situation, skip it.
- Every question must trigger a "wait, WHAT?!" reaction — but the answer must be a confirmed, real fact
- The correct answer should feel surprising or counterintuitive, but still verifiably true
- NOT too easy (boring) and NOT too obscure — sweet spot: feels familiar but answer shocks
- LANGUAGE: Write like you're talking to a 6th grader. Simple, everyday words only. No complex vocabulary.
- QUESTION STYLE: Who / What / How much / Which / Where only. Direct and punchy.
- MAX 6 WORDS per question text (strict — count them)
- EXACTLY 4 options. Options: single words or short phrases (max 3 words)
- NEVER true/false. Always 4 distinct options
- Wrong options must be plausible — same category as correct answer
- NO duplicate options within the question

STYLE EXAMPLES — copy this exact vibe of curiosity + surprise:
{"question_text":"What is the only organ that cannot get cancer?","options":["Liver","Heart","Kidney","Stomach"],"correct_index":1}
{"question_text":"Which animal cannot sleep?","options":["Shark","Bullfrog","Dolphin","Horse"],"correct_index":1}
{"question_text":"What part of the body heals the fastest?","options":["Lips","Eye","Tongue","Fingertip"],"correct_index":2}
{"question_text":"What was the old name of Japan?","options":["Daegu","Nippon","Cathay","Siam"],"correct_index":1}
{"question_text":"In which country is there no night in summer?","options":["Canada","Russia","Finland","Iceland"],"correct_index":2}

IMAGE RULE: ${imageMode}

Return ONLY valid JSON (no markdown, no extra text):
{"question_text":"...","options":["A","B","C","D"],"correct_index":0}`;

      console.error(`[replace] sending niche prompt (targeting: "${show.niche}"):\n${prompt}`);

      const msg = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 400,
        messages: [{ role: "user", content: prompt }],
      });

      const raw = (msg.content[0] as { type: string; text: string }).text.trim();
      console.error(`[replace] Claude raw response: ${raw}`);
      const jsonStart = raw.indexOf("{");
      const jsonEnd = raw.lastIndexOf("}") + 1;
      newParsed = JSON.parse(raw.slice(jsonStart, jsonEnd));
      console.error(`[replace] parsed question: "${newParsed.question_text}"`);
    } else {
      const genreLabel = genre.replace(/_/g, " ").toLowerCase();
      const contextNote = contextLines
        ? `\nThis quiz already has these questions — DO NOT repeat these topics:\n${contextLines}\n`
        : "";

      const prompt = `You are writing a single replacement question for a live quiz show.
Genre: ${genreLabel}${contextNote}
Generate exactly 1 multiple-choice question about ${genreLabel}.

DIFFICULTY: Easy-to-medium. General audience should have a fair chance — common knowledge, popular facts — but still tricky. Wrong options must tempt people to second-guess.

RULES:
1. Question text: maximum 20 words. Write like you're talking to a 6th grader — simple, everyday words only.
2. EXACTLY 4 options, each a SINGLE WORD only (e.g. "Paris", "1947", "Messi"). No phrases.
3. Wrong options must be plausible — same category as the correct answer.
4. correct_index: 0-based index of the correct option.
5. FACTS ONLY: The answer must be a real, verifiable, widely-accepted fact — not subjective or debatable.
6. Include "image_subject": a Wikipedia search term for a thematic/atmospheric image related to the topic — NOT the answer itself, NOT any of the 4 options.
7. Return ONLY valid JSON — no markdown, no extra text.

Format: {"question_text":"...","image_subject":"...","options":["A","B","C","D"],"correct_index":0}`;

      console.error(`[replace] sending legacy prompt (genre: "${genreLabel}"):\n${prompt}`);

      const msg = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 400,
        messages: [{ role: "user", content: prompt }],
      });

      const raw = (msg.content[0] as { type: string; text: string }).text.trim();
      console.error(`[replace] Claude raw response: ${raw}`);
      const jsonStart = raw.indexOf("{");
      const jsonEnd = raw.lastIndexOf("}") + 1;
      newParsed = JSON.parse(raw.slice(jsonStart, jsonEnd));
      console.error(`[replace] parsed question: "${newParsed.question_text}"`);
    }

    // Fetch image
    let imageUrl: string | null = null;
    if (newParsed.image_subject) {
      imageUrl = show.niche
        ? await fetchWikimediaCommonsImage(newParsed.image_subject)
        : await fetchWikipediaImage(newParsed.image_subject);
    }

    // Server-side shuffle: randomise correct answer position
    const correctWord = newParsed.options[newParsed.correct_index]!;
    const newCorrectIndex = Math.floor(Math.random() * 4);
    const wrongs = newParsed.options.filter((_, i) => i !== newParsed.correct_index);
    const newOptions: string[] = [];
    let w = 0;
    for (let i = 0; i < 4; i++) {
      newOptions.push(i === newCorrectIndex ? correctWord : wrongs[w++]!);
    }

    // Save at the same order_index so numbering stays intact
    let newQ = await prisma.quizQuestion.create({
      data: {
        show_id: showId,
        order_index,
        genre: genre as any,
        question_text: newParsed.question_text,
        options: newOptions,
        correct_index: newCorrectIndex,
        image_url: imageUrl,
      },
    });

    // Pexels fallback for niche mode
    if (show.niche && !imageUrl) {
      const images = await fetchImagesForNiche(show.niche, 1);
      if (images[0]) {
        newQ = await prisma.quizQuestion.update({
          where: { id: newQ.id },
          data: { image_url: images[0] },
        });
      }
    }

    // Generate audio immediately: "Question N. <question text>"
    const spokenText = `Question ${order_index + 1}. ${newQ.question_text}`;
    const audioUrl = await generateAndSaveAudio(spokenText).catch(() => null);
    if (audioUrl) {
      newQ = await prisma.quizQuestion.update({
        where: { id: newQ.id },
        data: { audio_url: audioUrl },
      });
    }

    return newQ;
  },

  async activateQuestion(questionId: number) {
    const q = await prisma.quizQuestion.findUniqueOrThrow({ where: { id: questionId } });
    // Allow re-activation of PENDING, ACTIVE, and BUZZED questions.
    // REVEALED questions cannot be re-activated.
    if (q.status !== "PENDING" && q.status !== "ACTIVE" && q.status !== "BUZZED") {
      throw new Error(`Cannot activate question with status ${q.status}`);
    }

    // Generate audio on first activation (only if not already generated)
    if (!q.audio_url) {
      const spokenText = `Question ${q.order_index + 1}. ${q.question_text}`;
      const audioUrl = await generateAndSaveAudio(spokenText).catch(() => null);
      if (audioUrl) {
        await prisma.quizQuestion.update({ where: { id: questionId }, data: { audio_url: audioUrl } });
      }
    }

    await prisma.quizShow.update({ where: { id: q.show_id }, data: { status: "ACTIVE" } });
    return prisma.quizQuestion.update({
      where: { id: questionId },
      data: { status: "ACTIVE", activated_at: new Date() },
    });
  },

  async getBuzz(buzzId: number) {
    return prisma.quizBuzz.findUniqueOrThrow({
      where: { id: buzzId },
      select: { question_id: true, contestant_id: true },
    });
  },

  // isWinner is determined by the in-memory buzzLocks map in quiz.ws.ts (Node.js single-threaded
  // → no race condition possible there). We pass it in so the DB record always matches what
  // was broadcast — eliminating the previous race where two concurrent Neon transactions could
  // produce a different DB winner than the in-memory winner.
  async recordBuzz(questionId: number, contestantId: number, isWinner: boolean) {
    return prisma.$transaction(async (tx) => {
      const question = await tx.quizQuestion.findUnique({
        where: { id: questionId },
        select: { status: true, activated_at: true },
      });
      if (!question || !question.activated_at) return null;

      // Winner: question must still be ACTIVE (guards against server-restart edge case).
      // Loser: accept ACTIVE or BUZZED — the winner's transaction may have already committed.
      if (isWinner) {
        if (question.status !== "ACTIVE") return null;
        // Transition to BUZZED (was ACTIVE — guaranteed since we just checked above)
        await tx.quizQuestion.update({ where: { id: questionId }, data: { status: "BUZZED" } });
      } else {
        if (question.status !== "ACTIVE" && question.status !== "BUZZED") return null;
      }

      const deltaMs = Date.now() - question.activated_at.getTime();

      return tx.quizBuzz.create({
        data: { question_id: questionId, contestant_id: contestantId, delta_ms: deltaMs, is_winner: isWinner },
        include: {
          contestant: { select: { id: true, show_id: true, name: true, side: true, score: true } },
          question: { select: { correct_index: true } },
        },
      });
    });
  },

  // Called by the host immediately when they click an option — no buzzId needed.
  // Looks up the winning buzz by questionId. DB write completes well within
  // human reaction time (~200ms) so this will always find the record.
  async markResultByQuestion(questionId: number, isCorrect: boolean) {
    const t0 = Date.now();
    const ts = (label: string) => console.log(`[markResultByQuestion:${label}] +${Date.now() - t0}ms`);

    // Fast path: use in-memory cache populated by quiz.ws.ts after DB write completes.
    // This eliminates the ~600ms findFirst round-trip to Neon.
    const cached = _buzzWinnerCache.get(questionId);
    let winningBuzz: BuzzWinnerSnapshot | Awaited<ReturnType<typeof prisma.quizBuzz.findFirst<{
      include: { contestant: true; question: { select: { correct_index: true } } };
    }>>> = cached ?? null;

    if (cached) {
      ts("findWinningBuzz(cache-hit)");
    } else {
      // Slow path: cache miss (e.g. server restarted between buzz and host click).
      // Retry up to 3 times in case the background DB write hasn't finished yet.
      winningBuzz = await prisma.quizBuzz.findFirst({
        where: { question_id: questionId, is_winner: true },
        include: { contestant: true, question: { select: { correct_index: true } } },
        orderBy: { id: "desc" },
      });
      ts("findWinningBuzz(db-miss-1)");
      for (let attempt = 0; !winningBuzz && attempt < 3; attempt++) {
        console.log(`[markResultByQuestion] buzz not found yet — waiting 300ms (attempt ${attempt + 1}/3) +${Date.now() - t0}ms`);
        await new Promise((r) => setTimeout(r, 300));
        winningBuzz = await prisma.quizBuzz.findFirst({
          where: { question_id: questionId, is_winner: true },
          include: { contestant: true, question: { select: { correct_index: true } } },
          orderBy: { id: "desc" },
        });
        ts(`findWinningBuzz(db-retry${attempt + 1})`);
      }
    }
    if (!winningBuzz) throw new Error(`No winning buzz found for question ${questionId}`);
    console.log(`[markResultByQuestion] winningBuzz id=${winningBuzz.id} contestantId=${winningBuzz.contestant_id} contestant=${winningBuzz.contestant.name} isCorrect=${isCorrect}`);

    const showId = winningBuzz.contestant.show_id;

    // Run all read-only lookups in parallel — no writes yet.
    const [lastQ, currentContestants, secondChanceContestant] = await Promise.all([
      prisma.quizQuestion.findFirst({
        where: { show_id: showId },
        orderBy: { order_index: "desc" },
        select: { id: true },
      }),
      prisma.quizContestant.findMany({
        where: { show_id: showId },
        select: { id: true, name: true, side: true, score: true },
        orderBy: { side: "asc" },
      }),
      !isCorrect
        ? prisma.quizContestant.findFirst({
            where: { show_id: showId, id: { not: winningBuzz.contestant_id } },
            select: { id: true, name: true, side: true },
          })
        : Promise.resolve(null),
    ]);
    ts("parallelLookups(lastQ+contestants+secondChance)");

    const points = lastQ?.id === questionId ? 10 : 1;

    // Build optimistic contestant scores immediately (no DB write awaited yet).
    const contestants = isCorrect
      ? currentContestants.map((c) =>
          c.id === winningBuzz!.contestant_id ? { ...c, score: c.score + points } : c
        )
      : currentContestants;

    // correct_index comes from the buzz include — no need to await the reveal write.
    const correctIndex: number | null = isCorrect ? (winningBuzz.question?.correct_index ?? null) : null;

    if (!isCorrect) {
      console.log(`[markResultByQuestion] wrong answer — winner=${winningBuzz.contestant.name}(id=${winningBuzz.contestant_id}) secondChance=${secondChanceContestant?.name}(id=${secondChanceContestant?.id})`);
    }

    // Fire all DB writes in background — caller can emit scores_update immediately.
    const bgWrites = isCorrect
      ? Promise.all([
          prisma.quizBuzz.update({ where: { id: winningBuzz.id }, data: { is_correct: true } }),
          prisma.quizContestant.update({ where: { id: winningBuzz.contestant_id }, data: { score: { increment: points } } }),
          prisma.quizQuestion.update({ where: { id: questionId }, data: { status: "REVEALED" } }),
        ])
      : prisma.quizBuzz.update({ where: { id: winningBuzz.id }, data: { is_correct: false } });

    bgWrites.catch((err: unknown) => console.error("[markResultByQuestion] background DB write failed:", err));
    ts("bgWritesFired — returning optimistic data");

    return { buzz: winningBuzz, contestants, secondChanceContestant, correctIndex };
  },

  async markResult(buzzId: number, isCorrect: boolean) {
    const buzz = await prisma.quizBuzz.update({
      where: { id: buzzId },
      data: { is_correct: isCorrect },
      include: { contestant: true },
    });
    let secondChanceContestant = null;
    if (isCorrect) {
      await prisma.quizContestant.update({
        where: { id: buzz.contestant_id },
        data: { score: { increment: 1 } },
      });
    } else {
      secondChanceContestant = await prisma.quizContestant.findFirst({
        where: { show_id: buzz.contestant.show_id, id: { not: buzz.contestant_id } },
        select: { id: true, name: true, side: true },
      });
    }
    const contestants = await prisma.quizContestant.findMany({
      where: { show_id: buzz.contestant.show_id },
      select: { id: true, name: true, side: true, score: true },
      orderBy: { side: "asc" },
    });
    return { buzz, contestants, secondChanceContestant };
  },

  async markSecondChanceResult(questionId: number, contestantId: number, isCorrect: boolean) {
    if (isCorrect) {
      // Last question is worth 10 points; need show_id from question
      const q = await prisma.quizQuestion.findUnique({ where: { id: questionId }, select: { show_id: true, order_index: true } });
      const lastQ = q ? await prisma.quizQuestion.findFirst({
        where: { show_id: q.show_id },
        orderBy: { order_index: "desc" },
        select: { id: true },
      }) : null;
      const points = lastQ?.id === questionId ? 10 : 1;
      await prisma.quizContestant.update({
        where: { id: contestantId },
        data: { score: { increment: points } },
      });
    }
    // Always reveal the question after second chance (correct or wrong)
    const question = await prisma.quizQuestion.update({
      where: { id: questionId },
      data: { status: "REVEALED" },
    });
    const contestants = await prisma.quizContestant.findMany({
      where: { show_id: question.show_id },
      select: { id: true, name: true, side: true, score: true },
      orderBy: { side: "asc" },
    });
    const contestant = await prisma.quizContestant.findUnique({
      where: { id: contestantId },
      select: { side: true },
    });
    return { question, contestants, side: contestant?.side ?? null };
  },

  async getWinningBuzz(questionId: number) {
    return prisma.quizBuzz.findFirst({
      where: { question_id: questionId, is_winner: true },
      include: { contestant: { select: { name: true, side: true } } },
      orderBy: { server_ts: "desc" },
    });
  },

  async revealQuestion(questionId: number) {
    return prisma.quizQuestion.update({
      where: { id: questionId },
      data: { status: "REVEALED" },
    });
  },

  async unrevealQuestion(questionId: number) {
    return prisma.quizQuestion.update({
      where: { id: questionId },
      data: { status: "ACTIVE", activated_at: new Date() },
    });
  },
};
