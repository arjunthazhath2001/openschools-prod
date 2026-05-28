import type { Request, Response } from "express";
import { authService } from "./auth.service.js";

export const authController = {
  async getRole(req: Request, res: Response) {
    const { clerk_user_id } = req.params as { clerk_user_id: string };
    const user = await authService.getUserByClerkId(clerk_user_id);
    if (!user) { res.status(404).json({ role: null }); return; }
    res.json({ role: user.role });
  },

  async listUsers(_req: Request, res: Response) {
    try {
      const users = await authService.listUsers();
      res.json(users);
    } catch (err: any) {
      console.error("[auth/listUsers] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },

  async listStudents(req: Request, res: Response) {
    const email = req.query.email ? String(req.query.email) : undefined;
    try {
      const students = await authService.listStudents(email);
      res.json(students);
    } catch (err: any) {
      console.error("[auth/listStudents] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },

  async listTeachers(req: Request, res: Response) {
    const email = req.query.email ? String(req.query.email) : undefined;
    try {
      const teachers = await authService.listTeachers(email);
      res.json(teachers);
    } catch (err: any) {
      console.error("[auth/listTeachers] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },

  async updateUser(req: Request, res: Response) {
    const id = Number(req.params["id"]);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid user id" }); return; }
    const { role, name } = req.body ?? {};
    const validRoles = ["STUDENT", "TEACHER", "ADMIN"];
    if (role !== undefined && !validRoles.includes(role)) {
      res.status(400).json({ error: "Invalid role" }); return;
    }
    const updated = await authService.updateUser(id, { role, name });
    res.json(updated);
  },

  async sync(req: Request, res: Response) {
    const { clerk_user_id, name, email } = req.body ?? {};
    if (!clerk_user_id || !email) {
      res.status(400).json({ error: "clerk_user_id and email are required" });
      return;
    }
    try {
      const user = await authService.syncUser({ clerk_user_id, name: name ?? email.split("@")[0], email });
      res.json(user);
    } catch (err: any) {
      console.error("[auth/sync] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },

  async sessionCheck(req: Request, res: Response) {
    const user_id    = Number(req.query.user_id);
    const session_id = String(req.query.session_id ?? "");
    if (!user_id || !session_id) { res.status(400).json({ valid: false }); return; }
    const result = await authService.checkSession(user_id, session_id);
    res.json(result);
  },

  async deleteUser(req: Request, res: Response) {
    const id = Number(req.params["id"]);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid user id" }); return; }
    try {
      await authService.deleteUser(id);
      res.json({ deleted: id });
    } catch (err: any) {
      console.error("[auth/deleteUser] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },

  async onboarding(req: Request, res: Response) {
    const { user_id, role, medium_language_id, school_id, grade_id, subject_ids, school_grade_subjects } = req.body ?? {};
    if (!user_id || !role || !["STUDENT", "TEACHER"].includes(role)) {
      res.status(400).json({ error: "user_id and role (STUDENT|TEACHER) are required" });
      return;
    }
    if (role === "STUDENT" && !Array.isArray(subject_ids)) {
      res.status(400).json({ error: "subject_ids must be an array" });
      return;
    }
    if (role === "TEACHER" && !Array.isArray(school_grade_subjects)) {
      res.status(400).json({ error: "school_grade_subjects must be an array" });
      return;
    }
    try {
      const result = await authService.completeOnboarding({
        user_id:               Number(user_id),
        role,
        medium_language_id:    medium_language_id ? Number(medium_language_id) : undefined,
        school_id:             school_id ? Number(school_id) : undefined,
        grade_id:              grade_id  ? Number(grade_id)  : undefined,
        subject_ids:           Array.isArray(subject_ids) ? subject_ids.map(Number) : undefined,
        school_grade_subjects: Array.isArray(school_grade_subjects)
          ? school_grade_subjects.map((sgs: any) => ({
              school_id:   Number(sgs.school_id),
              grade_id:    Number(sgs.grade_id),
              subject_ids: Array.isArray(sgs.subject_ids) ? sgs.subject_ids.map(Number) : [],
            }))
          : undefined,
      });
      res.json(result);
    } catch (err: any) {
      console.error("[auth/onboarding] error:", err.message);
      res.status(500).json({ error: err.message });
    }
  },
};
