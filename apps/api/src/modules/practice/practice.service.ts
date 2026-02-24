import { practiceRepository } from "./practice.repository.js";

export const practiceService = {

  async getLikeCount(question_id: number) {
    const count = await practiceRepository.getLikeCount(question_id);
    return { count };
  },

  async getComments(question_id: number) {
    return practiceRepository.getComments(question_id);
  },

  async getCommentCount(question_id: number) {
    const count = await practiceRepository.getCommentCount(question_id);
    return { count };
  },

  async addComment(question_id: number, body: { comment_text: string; guest_name?: string; parent_id?: number; image_url?: string }) {
    return practiceRepository.createComment({ question_id, ...body });
  },

  async reportQuestion(question_id: number, body: { report_type: string; report_reason: string }) {
    return practiceRepository.createReport({ question_id, ...body });
  },
};
