import { prisma } from "@repo/database";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export const quizService = {
  // ── Shows ─────────────────────────────────────────────────────────────────
  async createShow(title: string) {
    return prisma.quizShow.create({ data: { title } });
  },

  async getShow(showId: number) {
    return prisma.quizShow.findUnique({
      where: { id: showId },
      include: {
        contestants: {
          select: { id: true, name: true, username: true, side: true, score: true },
          orderBy: { side: "asc" },
        },
        questions: {
          orderBy: { order_index: "asc" },
        },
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
    return prisma.quizShow.update({
      where: { id: showId },
      data: { status: "FINISHED" },
    });
  },

  // ── Contestants ───────────────────────────────────────────────────────────
  async createContestant(
    showId: number,
    name: string,
    username: string,
    password: string,
    side: "LEFT" | "RIGHT"
  ) {
    const password_hash = await bcrypt.hash(password, 10);
    return prisma.quizContestant.create({
      data: { show_id: showId, name, username, password_hash, side },
      select: { id: true, name: true, username: true, side: true },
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
    await prisma.quizContestant.update({
      where: { id: contestant.id },
      data: { session_token },
    });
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

  // ── Questions ─────────────────────────────────────────────────────────────
  async generateQuestions(
    showId: number,
    genre: string,
    count: number,
    topicHint?: string
  ) {
    const topicLine = topicHint ? `Focus area: ${topicHint}.` : "";
    const genreLabel = genre.replace(/_/g, " ").toLowerCase();

    const prompt = `You are writing questions for a live quiz show on-screen. Generate exactly ${count} multiple-choice questions about ${genreLabel}. ${topicLine}

STRICT RULES:
1. Question text: maximum 20 words. Must be a single clear factual question that a general audience (not experts) can attempt. Slightly tricky is good — obvious giveaways are not.
2. Options: EXACTLY 4 options. Each option must be a SINGLE WORD — no phrases, no multi-word answers. (e.g. "Paris", "Newton", "1947", "Oxygen")
3. The 3 wrong options must be plausible — pick words that are in the same category as the correct answer so the audience is genuinely challenged. Avoid obviously wrong distractors.
4. correct_index: 0-based index (0, 1, 2, or 3) pointing to the correct option in the options array.
5. Vary which position (0–3) the correct answer appears in across questions.
6. Do NOT repeat questions or options within this batch.
7. Return ONLY a valid JSON array. No markdown, no explanation, no text outside the JSON.

Output format:
[
  {
    "question_text": "Which planet is known as the Red Planet?",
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
    const parsed: { question_text: string; options: string[]; correct_index: number }[] =
      JSON.parse(raw.slice(jsonStart, jsonEnd));

    // Find current max order_index
    const existing = await prisma.quizQuestion.findFirst({
      where: { show_id: showId },
      orderBy: { order_index: "desc" },
      select: { order_index: true },
    });
    let nextIndex = (existing?.order_index ?? -1) + 1;

    const created = await prisma.$transaction(
      parsed.map((q) =>
        prisma.quizQuestion.create({
          data: {
            show_id: showId,
            order_index: nextIndex++,
            genre: genre as any,
            question_text: q.question_text,
            options: q.options,
            correct_index: q.correct_index,
          },
        })
      )
    );
    return created;
  },

  async deleteQuestion(questionId: number) {
    return prisma.quizQuestion.delete({ where: { id: questionId } });
  },

  // ── Game flow ─────────────────────────────────────────────────────────────
  async activateQuestion(questionId: number) {
    const q = await prisma.quizQuestion.findUniqueOrThrow({ where: { id: questionId } });
    if (q.status !== "PENDING")
      throw new Error(`Question is already ${q.status}`);

    // Update show status to ACTIVE on first activation
    await prisma.quizShow.update({
      where: { id: q.show_id },
      data: { status: "ACTIVE" },
    });

    return prisma.quizQuestion.update({
      where: { id: questionId },
      data: { status: "ACTIVE", activated_at: new Date() },
    });
  },

  async recordBuzz(questionId: number, contestantId: number) {
    const question = await prisma.quizQuestion.findUniqueOrThrow({
      where: { id: questionId },
    });
    if (question.status !== "ACTIVE") return null; // buzzing is closed

    const activatedAt = question.activated_at;
    if (!activatedAt) return null;

    const now = new Date();
    const deltaMs = now.getTime() - activatedAt.getTime();

    // Check if already a winner for this question
    const existing = await prisma.quizBuzz.findFirst({
      where: { question_id: questionId, is_winner: true },
    });

    const isWinner = !existing;

    const buzz = await prisma.quizBuzz.create({
      data: {
        question_id: questionId,
        contestant_id: contestantId,
        delta_ms: deltaMs,
        is_winner: isWinner,
      },
      include: { contestant: { select: { name: true, side: true } } },
    });

    if (isWinner) {
      await prisma.quizQuestion.update({
        where: { id: questionId },
        data: { status: "BUZZED" },
      });
    }

    return buzz;
  },

  async markResult(buzzId: number, isCorrect: boolean) {
    const buzz = await prisma.quizBuzz.update({
      where: { id: buzzId },
      data: { is_correct: isCorrect },
      include: { contestant: true },
    });

    if (isCorrect) {
      await prisma.quizContestant.update({
        where: { id: buzz.contestant_id },
        data: { score: { increment: 1 } },
      });
    }

    // Return updated scores
    const contestants = await prisma.quizContestant.findMany({
      where: { show_id: buzz.contestant.show_id },
      select: { id: true, name: true, side: true, score: true },
      orderBy: { side: "asc" },
    });

    return { buzz, contestants };
  },

  async revealQuestion(questionId: number) {
    return prisma.quizQuestion.update({
      where: { id: questionId },
      data: { status: "REVEALED" },
    });
  },
};
