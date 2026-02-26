import type { Request, Response } from "express";
import { languagesService } from "./languages.service.js";

export const languagesController = {
  async getActive(req: Request, res: Response) {
    res.json(await languagesService.getActive());
  },

  async getAll(req: Request, res: Response) {
    res.json(await languagesService.getAll());
  },

  async create(req: Request, res: Response) {
    const { name, native_name, code } = req.body ?? {};
    const result = await languagesService.create(name, native_name, code);
    res.status(201).json(result);
  },

  async update(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
    const result = await languagesService.update(id, req.body);
    res.json(result);
  },
};
