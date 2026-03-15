import { practiceRepository } from "./practice.repository.js";

export const practiceService = {

  // SESSION TRACKING DISABLED
  // async getActiveSessionCount() {
  //   const count = await practiceRepository.getActiveSessionCount();
  //   return { count };
  // },

  async getLikeCount(question_id: number) {
    const count = await practiceRepository.getLikeCount(question_id);
    return { count };
  },

  async getQuestionLikeStatus(question_id: number, user_id: number) {
    return practiceRepository.getQuestionLikeStatus(question_id, user_id);
  },

  async toggleQuestionLike(question_id: number, user_id: number) {
    return practiceRepository.toggleQuestionLike(question_id, user_id);
  },

  async getComments(question_id: number) {
    return practiceRepository.getComments(question_id);
  },

  async getCommentCount(question_id: number) {
    const count = await practiceRepository.getCommentCount(question_id);
    return { count };
  },

  async addComment(question_id: number, body: { comment_text: string; guest_name?: string; parent_id?: number; image_url?: string; user_id?: number }) {
    return practiceRepository.createComment({ question_id, ...body });
  },

  async deleteComment(comment_id: number, guest_name: string) {
    const result = await practiceRepository.deleteComment(comment_id, guest_name);
    if (result.count === 0) throw new Error("Comment not found or not authorised");
    return { success: true };
  },

  async likeComment(comment_id: number) {
    return practiceRepository.likeComment(comment_id);
  },

  // SESSION TRACKING DISABLED
  // async startSession(user_id: number) {
  //   const session = await practiceRepository.startSession(user_id);
  //   return { session_id: session.id };
  // },

  // async heartbeatSession(session_id: number, user_id: number, seconds: number) {
  //   await practiceRepository.recordSessionTime(session_id, user_id, seconds, false);
  //   return { ok: true };
  // },

  // async endSession(session_id: number, user_id: number, seconds: number) {
  //   await practiceRepository.recordSessionTime(session_id, user_id, seconds, true);
  //   return { ok: true };
  // },

  async getUserStats(user_id: number) {
    return practiceRepository.getUserStats(user_id);
  },

  async getLikedQuestions(user_id: number) {
    const rows = await practiceRepository.getLikedQuestions(user_id);
    return rows.map((r) => ({ ...r.question, liked_at: r.created_at }));
  },

  async getUserComments(user_id: number) {
    const rows = await practiceRepository.getUserComments(user_id);
    return rows.map((r) => ({
      ...r.question,
      comment_id:        r.id,
      comment_text:      r.comment_text,
      comment_image_url: r.image_url,
      like_count:        r.like_count,
      commented_at:      r.created_at,
    }));
  },

  async getViewedIds(user_id: number) {
    return practiceRepository.getViewedIds(user_id);
  },

  async recordView(user_id: number, question_id: number) {
    await practiceRepository.recordView(user_id, question_id);
    return { ok: true };
  },

  async reportQuestion(question_id: number, body: { report_type: string; report_reason: string; reported_by?: number }) {
    return practiceRepository.createReport({ question_id, ...body });
  },
};
