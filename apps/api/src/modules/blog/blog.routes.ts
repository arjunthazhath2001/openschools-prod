import { Router } from "express";
import { blogController } from "./blog.controller.js";

const router = Router();

router.get("/",             blogController.getPosts);
router.post("/",            blogController.createPost);
router.get("/slug/:slug",   blogController.getPostBySlug);
router.get("/:id",          blogController.getPost);
router.patch("/:id",        blogController.updatePost);

export default router;
