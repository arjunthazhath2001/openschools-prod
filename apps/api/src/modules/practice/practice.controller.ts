import type { Request, Response } from "express";
import { practiceService } from "./practice.service.js";
import { addCommentSchema, reportSchema } from "./practice.schema.js";

export const practiceController = {

  // SESSION TRACKING DISABLED
  // async getActiveSessionCount(_req: Request, res: Response) {
  //   const result = await practiceService.getActiveSessionCount();
  //   res.json(result);
  // },

  async getLikeCount(req: Request, res: Response) {
    const id = Number(req.params.questionId);
    const result = await practiceService.getLikeCount(id);
    res.json(result);
  },

  async getQuestionLikeStatus(req: Request, res: Response) {
    const question_id = Number(req.params.questionId);
    const user_id     = Number(req.query.user_id);
    if (!user_id) { res.json({ liked: false }); return; }
    const result = await practiceService.getQuestionLikeStatus(question_id, user_id);
    res.json(result);
  },

  async toggleQuestionLike(req: Request, res: Response) {
    const question_id = Number(req.params.questionId);
    const { user_id } = req.body ?? {};
    if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
    try {
      const result = await practiceService.toggleQuestionLike(question_id, Number(user_id));
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  async getComments(req: Request, res: Response) {
    const id = Number(req.params.questionId);
    const comments = await practiceService.getComments(id);
    res.json(comments);
  },

  async getCommentCount(req: Request, res: Response) {
    const id = Number(req.params.questionId);
    const result = await practiceService.getCommentCount(id);
    res.json(result);
  },

  async addComment(req: Request, res: Response) {
    const id     = Number(req.params.questionId);
    const parsed = addCommentSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
    const comment = await practiceService.addComment(id, parsed.data);
    res.status(201).json(comment);
  },

  async deleteComment(req: Request, res: Response) {
    const id = Number(req.params.commentId);
    const { guest_name } = req.body ?? {};
    if (!guest_name) { res.status(400).json({ error: "guest_name required" }); return; }
    try {
      const result = await practiceService.deleteComment(id, guest_name);
      res.json(result);
    } catch (err: any) {
      res.status(403).json({ error: err.message });
    }
  },

  async likeComment(req: Request, res: Response) {
    const id = Number(req.params.commentId);
    try {
      const result = await practiceService.likeComment(id);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  // SESSION TRACKING DISABLED
  // async startSession(req: Request, res: Response) {
  //   const { user_id } = req.body ?? {};
  //   if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
  //   try {
  //     const result = await practiceService.startSession(Number(user_id));
  //     res.status(201).json(result);
  //   } catch (err: any) {
  //     res.status(500).json({ error: err.message });
  //   }
  // },

  // async heartbeatSession(req: Request, res: Response) {
  //   const id = Number(req.params.sessionId);
  //   const { user_id, seconds } = req.body ?? {};
  //   if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
  //   try {
  //     await practiceService.heartbeatSession(id, Number(user_id), Number(seconds ?? 0));
  //   } catch { }
  //   res.json({ ok: true });
  // },

  // async endSession(req: Request, res: Response) {
  //   const id = Number(req.params.sessionId);
  //   const { user_id, seconds } = req.body ?? {};
  //   if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
  //   try {
  //     await practiceService.endSession(id, Number(user_id), Number(seconds ?? 0));
  //   } catch { }
  //   res.json({ ok: true });
  // },

  async getUserStats(req: Request, res: Response) {
    const user_id = Number(req.query.user_id);
    if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
    const stats = await practiceService.getUserStats(user_id);
    res.json(stats);
  },

  async getLikedQuestions(req: Request, res: Response) {
    const user_id = Number(req.query.user_id);
    if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
    const questions = await practiceService.getLikedQuestions(user_id);
    res.json(questions);
  },

  async getMyComments(req: Request, res: Response) {
    const user_id = Number(req.query.user_id);
    if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
    const comments = await practiceService.getUserComments(user_id);
    res.json(comments);
  },

  async getViewedIds(req: Request, res: Response) {
    const user_id = Number(req.query.user_id);
    if (!user_id) { res.json([]); return; }
    const ids = await practiceService.getViewedIds(user_id);
    res.json(ids);
  },

  async recordView(req: Request, res: Response) {
    const question_id = Number(req.params.questionId);
    const { user_id } = req.body ?? {};
    if (!user_id) { res.status(400).json({ error: "user_id required" }); return; }
    try {
      const result = await practiceService.recordView(Number(user_id), question_id);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  async reportQuestion(req: Request, res: Response) {
    const id     = Number(req.params.questionId);
    const parsed = reportSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
    await practiceService.reportQuestion(id, parsed.data);
    res.status(201).json({ message: "Report submitted." });
  },
};
