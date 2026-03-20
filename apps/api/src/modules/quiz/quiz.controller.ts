import type { Request, Response } from "express";
import { prisma } from "@repo/database";
import { quizService } from "./quiz.service.js";
import { getIo } from "../../ws/socket.js";
import { setQuestionActive } from "../../ws/quiz.ws.js";

// In-memory set: showIds where OBS has started recording and the page should GO.
// Auto-clears after 60s so stale signals never block future recordings.
const recordingGoShows = new Set<number>();

export const quizController = {
  // ── Shows ─────────────────────────────────────────────────────────────────
  async createShow(req: Request, res: Response) {
    const { title } = req.body ?? {};
    if (!title) { res.status(400).json({ error: "title is required" }); return; }
    const show = await quizService.createShow(String(title));
    res.json(show);
  },

  async listShows(_req: Request, res: Response) {
    const shows = await quizService.listShows();
    res.json(shows);
  },

  async getShow(req: Request, res: Response) {
    const id = Number(req.params["showId"]);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const show = await quizService.getShow(id);
    if (!show) { res.status(404).json({ error: "Show not found" }); return; }
    res.json(show);
  },

  async endShow(req: Request, res: Response) {
    const id = Number(req.params["showId"]);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const show = await quizService.endShow(id);

    // Broadcast to all viewers
    const contestants = await quizService.getShow(id).then((s) => s?.contestants ?? []);
    getIo().to(`show:${id}`).emit("show_ended", { contestants });

    res.json(show);
  },

  // ── Contestants ───────────────────────────────────────────────────────────
  async createContestant(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    if (isNaN(showId)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const { name, username, password, side } = req.body ?? {};
    if (!name || !username || !password || !side) {
      res.status(400).json({ error: "name, username, password, side are required" });
      return;
    }
    if (side !== "LEFT" && side !== "RIGHT") {
      res.status(400).json({ error: "side must be LEFT or RIGHT" });
      return;
    }
    try {
      const contestant = await quizService.createContestant(showId, name, username, password, side);
      res.json(contestant);
    } catch (err: any) {
      if (err?.code === "P2002") {
        res.status(409).json({ error: "Username or side already taken for this show" });
        return;
      }
      throw err;
    }
  },

  async updateContestant(req: Request, res: Response) {
    const contestantId = Number(req.params["contestantId"]);
    if (isNaN(contestantId)) { res.status(400).json({ error: "Invalid contestantId" }); return; }
    const { name, username, password } = req.body ?? {};
    if (!name && (!username || !password)) {
      res.status(400).json({ error: "Provide either name, or both username and password" }); return;
    }
    try {
      let contestant;
      if (name && !username && !password) {
        contestant = await quizService.updateContestantName(contestantId, name);
      } else {
        contestant = await quizService.updateContestantCredentials(contestantId, username, password);
      }
      res.json(contestant);
    } catch (err: any) {
      if (err?.code === "P2002") {
        res.status(409).json({ error: "Username already taken for this show" }); return;
      }
      throw err;
    }
  },

  async loginContestant(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    if (isNaN(showId)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const { username, password } = req.body ?? {};
    if (!username || !password) {
      res.status(400).json({ error: "username and password are required" });
      return;
    }
    const result = await quizService.loginContestant(showId, username, password);
    if (!result) { res.status(401).json({ error: "Invalid credentials" }); return; }
    res.json(result);
  },

  // ── Question generation ───────────────────────────────────────────────────
  async generateQuestions(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    if (isNaN(showId)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const { genre = "GENERAL_KNOWLEDGE", count = 5, topic_hint, niche, is_image_based } = req.body ?? {};
    const result = await quizService.generateQuestions(
      showId,
      String(genre),
      Number(count),
      topic_hint ? String(topic_hint) : undefined,
      niche ? String(niche) : undefined,
      is_image_based === true
    );
    res.json(result);
  },

  async generateAudio(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    if (isNaN(showId)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const show = await quizService.generateAudioForShow(showId);
    res.json(show);
  },

  // Called by record-quiz.mjs after OBS starts recording — tells the page to GO
  async setRecordingGo(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    if (isNaN(showId)) { res.status(400).json({ error: "Invalid showId" }); return; }
    recordingGoShows.add(showId);
    setTimeout(() => recordingGoShows.delete(showId), 60_000); // auto-clear after 60s
    res.json({ ok: true });
  },

  // Polled by the autoplay page — returns 200 when OBS is recording, 204 when not yet
  async getRecordingGo(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    if (isNaN(showId)) { res.status(400).json({ error: "Invalid showId" }); return; }
    if (recordingGoShows.has(showId)) res.json({ ok: true });
    else res.status(204).end();
  },

  async updateTitle(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    if (isNaN(showId)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const { title } = req.body as { title?: string };
    if (!title?.trim()) { res.status(400).json({ error: "title required" }); return; }
    const show = await quizService.updateTitle(showId, title.trim());
    res.json(show);
  },

  async updateHook(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    if (isNaN(showId)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const { hook } = req.body as { hook?: string };
    if (!hook?.trim()) { res.status(400).json({ error: "hook required" }); return; }
    const show = await quizService.updateHook(showId, hook.trim());
    res.json(show);
  },

  async saveVideoPath(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    if (isNaN(showId)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const { video_path } = req.body as { video_path?: string };
    if (!video_path) { res.status(400).json({ error: "video_path required" }); return; }
    const show = await quizService.saveVideoPath(showId, video_path);
    res.json(show);
  },

  async replaceAllQuestions(req: Request, res: Response) {
    const id = Number(req.params["showId"]);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const show = await quizService.replaceAllQuestions(id);
    res.json(show);
  },

  async deleteShow(req: Request, res: Response) {
    const id = Number(req.params["showId"]);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid showId" }); return; }
    await quizService.deleteShow(id);
    res.json({ ok: true });
  },

  async moveShowToMonth(req: Request, res: Response) {
    const id = Number(req.params["showId"]);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid showId" }); return; }
    const { month } = req.body as { month?: number };
    if (!Number.isInteger(month) || (month as number) < 1) {
      res.status(400).json({ error: "month must be a positive integer" }); return;
    }
    const show = await quizService.moveShowToMonth(id, month as number);
    res.json(show);
  },

  async deleteQuestion(req: Request, res: Response) {
    const questionId = Number(req.params["questionId"]);
    if (isNaN(questionId)) { res.status(400).json({ error: "Invalid questionId" }); return; }
    await quizService.deleteQuestion(questionId);
    res.json({ ok: true });
  },

  async replaceQuestion(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    const questionId = Number(req.params["questionId"]);
    if (isNaN(showId) || isNaN(questionId)) { res.status(400).json({ error: "Invalid showId or questionId" }); return; }
    const newQuestion = await quizService.replaceQuestion(showId, questionId);
    res.json(newQuestion);
  },

  async updateQuestionImage(req: Request, res: Response) {
    const questionId = Number(req.params["questionId"]);
    if (isNaN(questionId)) { res.status(400).json({ error: "Invalid questionId" }); return; }
    const { image_url } = req.body as { image_url?: string | null };
    // image_url can be a URL string (set) or null/empty string (clear)
    const value = image_url || null;
    const q = await prisma.quizQuestion.update({ where: { id: questionId }, data: { image_url: value } });
    res.json(q);
  },

  // ── Game flow ─────────────────────────────────────────────────────────────
  async activateQuestion(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    const questionId = Number(req.params["questionId"]);
    if (isNaN(showId) || isNaN(questionId)) {
      res.status(400).json({ error: "Invalid id" }); return;
    }
    const question = await quizService.activateQuestion(questionId);

    // Sync the in-memory buzz lock so the fast-path knows this question is live
    setQuestionActive(questionId, question.activated_at!.getTime());

    getIo().to(`show:${showId}`).emit("question_active", {
      question: {
        id: question.id,
        question_text: question.question_text,
        options: question.options,
        genre: question.genre,
        order_index: question.order_index,
        status: question.status,
        correct_index: question.correct_index,
        image_url: question.image_url,
        activated_at: question.activated_at,
      },
    });

    res.json(question);
  },

  async revealQuestion(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    const questionId = Number(req.params["questionId"]);
    if (isNaN(showId) || isNaN(questionId)) {
      res.status(400).json({ error: "Invalid id" }); return;
    }
    const question = await quizService.revealQuestion(questionId);

    getIo().to(`show:${showId}`).emit("question_revealed", {
      questionId,
      correct_index: question.correct_index,
    });

    res.json(question);
  },

  async unrevealQuestion(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    const questionId = Number(req.params["questionId"]);
    if (isNaN(showId) || isNaN(questionId)) {
      res.status(400).json({ error: "Invalid id" }); return;
    }
    const question = await quizService.unrevealQuestion(questionId);
    getIo().to(`show:${showId}`).emit("question_unreveal", { questionId });
    res.json(question);
  },

  async markResultByQuestion(req: Request, res: Response) {
    const t0 = Date.now();
    const showId = Number(req.params["showId"]);
    const questionId = Number(req.params["questionId"]);
    console.log(`[markResultByQuestion:controller] RECEIVED showId=${showId} questionId=${questionId} is_correct=${req.body?.is_correct}`);
    if (isNaN(showId) || isNaN(questionId)) {
      res.status(400).json({ error: "Invalid id" }); return;
    }
    const { is_correct } = req.body ?? {};
    if (typeof is_correct !== "boolean") {
      res.status(400).json({ error: "is_correct (boolean) is required" }); return;
    }

    const { buzz, contestants, secondChanceContestant, correctIndex } =
      await quizService.markResultByQuestion(questionId, is_correct);

    console.log(`[markResultByQuestion:controller] service done +${Date.now() - t0}ms — emitting answer_result + scores_update + question_revealed now at ${new Date().toISOString()}`);

    getIo().to(`show:${showId}`).emit("answer_result", {
      result: is_correct ? "correct" : "wrong",
      contestantId: buzz.contestant_id,
      side: (buzz.contestant as { side: string }).side,
    });

    getIo().to(`show:${showId}`).emit("scores_update", { contestants });

    if (is_correct && correctIndex !== null) {
      // Auto-reveal so contestants' syncFromRest no longer finds this question as BUZZED
      // reason="auto" tells the stream widget to skip duplicate sound/color (handleOptionClick already played it)
      getIo().to(`show:${showId}`).emit("question_revealed", {
        questionId,
        correct_index: correctIndex,
        reason: "auto",
      });
    } else if (!is_correct && secondChanceContestant) {
      getIo().to(`show:${showId}`).emit("second_chance_active", {
        questionId: buzz.question_id,
        contestantId: secondChanceContestant.id,
        name: secondChanceContestant.name,
        side: secondChanceContestant.side,
      });
    }

    res.json({ buzz, contestants });
  },

  async markResult(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    const buzzId = Number(req.params["buzzId"]);
    if (isNaN(showId) || isNaN(buzzId)) {
      res.status(400).json({ error: "Invalid id" }); return;
    }
    const { is_correct } = req.body ?? {};
    if (typeof is_correct !== "boolean") {
      res.status(400).json({ error: "is_correct (boolean) is required" }); return;
    }

    const { buzz, contestants, secondChanceContestant } =
      await quizService.markResult(buzzId, is_correct);

    // Broadcast result so all panels flash green or red
    getIo().to(`show:${showId}`).emit("answer_result", {
      result: is_correct ? "correct" : "wrong",
      contestantId: buzz.contestant_id,
      side: (buzz.contestant as { side: string }).side,
    });

    getIo().to(`show:${showId}`).emit("scores_update", { contestants });

    if (!is_correct && secondChanceContestant) {
      // First wrong answer — notify host that the other contestant gets a direct attempt
      getIo().to(`show:${showId}`).emit("second_chance_active", {
        questionId: buzz.question_id,
        contestantId: secondChanceContestant.id,
        name: secondChanceContestant.name,
        side: secondChanceContestant.side,
      });
    }

    res.json({ buzz, contestants });
  },

  async markSecondChanceResult(req: Request, res: Response) {
    const showId = Number(req.params["showId"]);
    const questionId = Number(req.params["questionId"]);
    if (isNaN(showId) || isNaN(questionId)) {
      res.status(400).json({ error: "Invalid id" }); return;
    }
    const { contestant_id, is_correct } = req.body ?? {};
    if (typeof contestant_id !== "number" || typeof is_correct !== "boolean") {
      res.status(400).json({ error: "contestant_id (number) and is_correct (boolean) are required" }); return;
    }

    const { question, contestants, side } =
      await quizService.markSecondChanceResult(questionId, contestant_id, is_correct);

    getIo().to(`show:${showId}`).emit("answer_result", {
      result: is_correct ? "correct" : "wrong",
      contestantId: contestant_id,
      side,
    });

    getIo().to(`show:${showId}`).emit("scores_update", { contestants });

    // Always reveal after second chance; reason="second_chance" tells UI to skip duplicate sound/color
    getIo().to(`show:${showId}`).emit("question_revealed", {
      questionId,
      correct_index: question.correct_index,
      reason: "second_chance",
    });

    res.json({ contestants });
  },
};
