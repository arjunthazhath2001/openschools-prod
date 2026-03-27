import { type Request, type Response } from "express";
import { interestsService } from "./interests.service.js";

export const interestsController = {
  getStatus: async (req: Request, res: Response) => {
    const syllabus_id = Number(req.params.syllabusId);
    const clerk_user_id = req.query.clerk_user_id as string | undefined;
    if (!syllabus_id) { res.status(400).json({ error: "syllabusId required" }); return; }
    const status = await interestsService.getStatus(clerk_user_id, syllabus_id);
    res.json(status);
  },

  register: async (req: Request, res: Response) => {
    const { clerk_user_id, syllabus_id } = req.body as { clerk_user_id: string; syllabus_id: number };
    if (!clerk_user_id || !syllabus_id) { res.status(400).json({ error: "clerk_user_id and syllabus_id required" }); return; }
    await interestsService.register(clerk_user_id, syllabus_id);
    res.json({ ok: true });
  },

  remove: async (req: Request, res: Response) => {
    const { clerk_user_id, syllabus_id } = req.body as { clerk_user_id: string; syllabus_id: number };
    if (!clerk_user_id || !syllabus_id) { res.status(400).json({ error: "clerk_user_id and syllabus_id required" }); return; }
    await interestsService.remove(clerk_user_id, syllabus_id);
    res.json({ ok: true });
  },

  adminGetAll: async (_req: Request, res: Response) => {
    const rows = await interestsService.adminGetAll();
    res.json(rows);
  },
};
