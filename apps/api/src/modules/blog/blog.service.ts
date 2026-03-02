import { blogRepository } from "./blog.repository.js";

export const blogService = {
  getPosts: () => blogRepository.findAll(),

  getPublishedPosts: () => blogRepository.findPublished(),

  getPost: (id: number) => blogRepository.findById(id),

  getPostBySlug: (slug: string) => blogRepository.findBySlug(slug),

  createPost: (data: {
    title: string; slug: string; content: string;
    metaTitle: string; metaDescription: string; excerpt: string;
  }) => blogRepository.create(data),

  updatePost: async (id: number, data: any) => {
    const updateData: any = { ...data };
    // Auto-set publishedAt the first time a post is published
    if (data.published === true) {
      const current = await blogRepository.findById(id);
      if (current && !current.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }
    return blogRepository.update(id, updateData);
  },
};
