import { prisma } from "@repo/database";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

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
    return prisma.quizShow.findMany({
      orderBy: { created_at: "desc" },
      include: {
        contestants: { select: { id: true, name: true, side: true, score: true } },
        _count: { select: { questions: true } },
      },
    });
  },

  async endShow(showId: number) {
    return prisma.quizShow.update({ where: { id: showId }, data: { status: "FINISHED" } });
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
    topicHint?: string
  ) {
    const topicLine = topicHint ? `Focus area: ${topicHint}.` : "";
    const genreLabel = genre.replace(/_/g, " ").toLowerCase();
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
- GOOD examples: question about "which country launched the first strike on Iran" → image_subject could be "Iran war 2026" or "Iranian military" or "Tehran skyline" — NOT "Israel", "USA", "Saudi Arabia", "Jordan".
- GOOD examples: question about "what weapon type did Iran use" → image_subject could be "Iranian military parade" or "Middle East conflict" — NOT "drone", "missile", "submarine", "artillery".
- GOOD examples: question about "who won the 2024 Olympics 100m" → image_subject could be "2024 Paris Olympics" — NOT the athlete's name.

RULES FOR ALL QUESTIONS:
1. Question text: maximum 20 words.
2. Options: EXACTLY 4, each a SINGLE WORD only (e.g. "Paris", "1947", "Messi"). No phrases.
3. Wrong options must be plausible — same category as the correct answer.
4. correct_index: 0-based index of the correct option.
5. No repeated questions or duplicate words within one question's options.
6. Return ONLY a valid JSON array — no markdown, no text outside the JSON.

Output format:
[
  {
    "question_text": "Who is this world leader?",
    "image_subject": "Benjamin Netanyahu",
    "options": ["Abbas", "Netanyahu", "Gantz", "Lapid"],
    "correct_index": 1
  },
  {
    "question_text": "Which planet is known as the Red Planet?",
    "image_subject": "Solar system planets",
    "options": ["Venus", "Mars", "Jupiter", "Saturn"],
    "correct_index": 1
  }
]`;

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = (message.content[0] as { type: string; text: string }).text.trim();
    const jsonStart = raw.indexOf("[");
    const jsonEnd = raw.lastIndexOf("]") + 1;
    const parsed: {
      question_text: string;
      options: string[];
      correct_index: number;
      image_subject?: string;
    }[] = JSON.parse(raw.slice(jsonStart, jsonEnd));

    // Fetch Wikipedia images in parallel for image questions
    const withImages = await Promise.all(
      parsed.map(async (q) => ({
        ...q,
        image_url: q.image_subject ? await fetchWikipediaImage(q.image_subject) : null,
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

    const existing = await prisma.quizQuestion.findFirst({
      where: { show_id: showId },
      orderBy: { order_index: "desc" },
      select: { order_index: true },
    });
    let nextIndex = (existing?.order_index ?? -1) + 1;

    return prisma.$transaction(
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
  },

  async deleteQuestion(questionId: number) {
    // Delete child buzzes first to satisfy FK constraint
    await prisma.quizBuzz.deleteMany({ where: { question_id: questionId } });
    return prisma.quizQuestion.delete({ where: { id: questionId } });
  },

  async activateQuestion(questionId: number) {
    const q = await prisma.quizQuestion.findUniqueOrThrow({ where: { id: questionId } });
    // Allow re-activation of PENDING, ACTIVE, and BUZZED questions.
    // REVEALED questions cannot be re-activated.
    if (q.status !== "PENDING" && q.status !== "ACTIVE" && q.status !== "BUZZED") {
      throw new Error(`Cannot activate question with status ${q.status}`);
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
