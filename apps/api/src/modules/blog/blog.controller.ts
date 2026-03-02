import type { Request, Response } from "express";
import { blogService } from "./blog.service.js";
import { createPostSchema, updatePostSchema, postIdParamSchema } from "./blog.schema.js";

export const blogController = {
  async getPosts(req: Request, res: Response) {
    const onlyPublished = req.query.published === "true";
    const data = onlyPublished
      ? await blogService.getPublishedPosts()
      : await blogService.getPosts();
    res.json(data);
  },

  async getPost(req: Request, res: Response) {
    const { id } = postIdParamSchema.parse(req.params);
    const data   = await blogService.getPost(id);
    if (!data) return void res.status(404).json({ message: "Post not found" });
    res.json(data);
  },

  async getPostBySlug(req: Request, res: Response) {
    const slug = String(req.params["slug"]);
    const data = await blogService.getPostBySlug(slug);
    if (!data) return void res.status(404).json({ message: "Post not found" });
    res.json(data);
  },

  async createPost(req: Request, res: Response) {
    try {
      const data   = createPostSchema.parse(req.body);
      const result = await blogService.createPost(data);
      res.status(201).json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed to create post" }); }
  },

  async updatePost(req: Request, res: Response) {
    try {
      const { id } = postIdParamSchema.parse(req.params);
      const data   = updatePostSchema.parse(req.body);
      const result = await blogService.updatePost(id, data);
      res.json(result);
    } catch (err: any) { res.status(400).json({ message: err?.message ?? "Failed to update post" }); }
  },
};
