import type { Request, Response } from "express";
import { practiceService } from "./practice.service.js";
import { addCommentSchema, reportSchema } from "./practice.schema.js";

export const practiceController = {

  async getLikeCount(req: Request, res: Response) {
    const id = Number(req.params.questionId);
    const result = await practiceService.getLikeCount(id);
    res.json(result);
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

  async reportQuestion(req: Request, res: Response) {
    const id     = Number(req.params.questionId);
    const parsed = reportSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
    await practiceService.reportQuestion(id, parsed.data);
    res.status(201).json({ message: "Report submitted." });
  },
};
