import { authRepository } from "./auth.repository.js";

export const authService = {
  listUsers:    () => authRepository.listUsers(),
  listStudents: (email?: string) => authRepository.listStudents(email),
  listTeachers: (email?: string) => authRepository.listTeachers(email),
  checkSession: (user_id: number, session_id: string) => authRepository.checkSession(user_id, session_id),
  updateUser: (id: number, data: { role?: string; name?: string }) => authRepository.updateUser(id, data),
  getUserByClerkId: (clerk_user_id: string) => authRepository.getUserByClerkId(clerk_user_id),
  deleteUser: (id: number) => authRepository.deleteUser(id),

  async syncUser(data: { clerk_user_id: string; name: string; email: string }) {
    const base      = (data.email.split("@")[0] ?? data.email).replace(/[^a-z0-9_]/gi, "_").toLowerCase();
    const username  = `${base}_${Date.now().toString(36)}`;
    const avatar_id = await authRepository.getDefaultAvatarId();
    return authRepository.upsertUser({ ...data, username, avatar_id });
  },

  async completeOnboarding(data: {
    user_id:               number;
    role:                  "STUDENT" | "TEACHER";
    medium_language_id?:   number;
    school_id?:            number;
    grade_id?:             number;
    subject_ids?:          number[];
    school_grade_subjects?: { school_id: number; grade_id: number; subject_ids: number[] }[];
  }) {
    if (data.role === "STUDENT") {
      if (!data.school_id || !data.grade_id) throw new Error("school_id and grade_id required for student");
      return authRepository.completeStudentOnboarding({
        user_id:            data.user_id,
        school_id:          data.school_id,
        grade_id:           data.grade_id,
        subject_ids:        data.subject_ids ?? [],
        medium_language_id: data.medium_language_id,
      });
    } else {
      if (!data.school_grade_subjects?.length) throw new Error("school_grade_subjects required for teacher");
      return authRepository.completeTeacherOnboarding({
        user_id:               data.user_id,
        school_grade_subjects: data.school_grade_subjects,
        medium_language_id:    data.medium_language_id,
      });
    }
  },
};
