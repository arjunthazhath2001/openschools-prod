import { prisma } from "@repo/database";
import { randomUUID } from "crypto";

// ─── Spirit animal assignment ─────────────────────────────────────────────────
// Keep order identical to the ANIMALS / ADJECTIVES arrays in apps/web/app/dashboard/page.tsx

const ANIMAL_NAMES = [
  "Shark","Fox","Owl","Wolf","Eagle","Dolphin","Lion","Octopus","Penguin","Butterfly",
  "Raccoon","Otter","Hedgehog","Kangaroo","Flamingo","Peacock","Parrot","Giraffe","Elephant","Turtle",
  "Crocodile","Sloth","Zebra","Swan","Rhino","Hippo","Leopard","Lobster","Crab","Whale",
  "Skunk","Badger","Llama","Frog","Lizard","Squid","Beaver","Seal","Deer","Bison",
] as const;

const ADJECTIVE_NAMES = [
  "Cosmic","Silent","Ancient","Fierce","Noble","Swift","Mystic","Bold","Clever","Dark",
  "Bright","Stormy","Arctic","Golden","Iron","Shadow","Thunder","Crystal","Lunar","Solar",
  "Neon","Electric","Phantom","Wandering","Vigilant","Radiant","Frozen","Burning","Midnight","Sapphire",
  "Emerald","Crimson","Obsidian","Stellar","Atomic","Quantum","Digital","Primal","Sacred","Vivid",
] as const;

function computeSpirit(userId: number) {
  const spirit_animal    = ANIMAL_NAMES[userId % ANIMAL_NAMES.length]!;
  const spirit_adjective = ADJECTIVE_NAMES[Math.floor(userId / ANIMAL_NAMES.length) % ADJECTIVE_NAMES.length]!;
  return { spirit_animal, spirit_adjective };
}

export const authRepository = {
  /** Returns the first avatar id, creating a placeholder if the table is empty. */
  async getDefaultAvatarId(): Promise<number> {
    const existing = await prisma.avatar.findFirst({ select: { id: true } });
    if (existing) return existing.id;
    const created = await prisma.avatar.create({
      data: { animal_name: "Default", svg_path: "/avatars/default.svg" },
      select: { id: true },
    });
    return created.id;
  },

  upsertUser: async (data: {
    clerk_user_id: string;
    name:          string;
    email:         string;
    username:      string;
    avatar_id:     number;
  }) => {
    // A fresh UUID is written to active_session_id on every login. The practice page
    // polls /auth/session-check every 2 minutes — if the stored UUID no longer matches
    // the browser's copy, it means another device logged in and replaced it, so this
    // session is signed out. Single-active-session semantics without Clerk premium features.
    const session_id = randomUUID();

    // If no user exists with this clerk_user_id, check by email.
    // This handles Clerk instance switches (dev → prod) where the same email
    // gets a new clerk_user_id — we update the existing record instead of
    // creating a duplicate (which would also hit a unique-email constraint).
    const existingByClerkId = await prisma.user.findFirst({
      where:  { clerk_user_id: data.clerk_user_id },
      select: { id: true },
    });

    const SPIRIT_SELECT = { id: true, name: true, email: true, username: true, role: true, onboarding_complete: true, spirit_animal: true, spirit_adjective: true } as const;

    if (!existingByClerkId) {
      const existingByEmail = await prisma.user.findFirst({
        where:  { email: data.email },
        select: { id: true },
      });
      if (existingByEmail) {
        let user = await prisma.user.update({
          where:  { id: existingByEmail.id },
          data:   { clerk_user_id: data.clerk_user_id, name: data.name, active_session_id: session_id },
          select: SPIRIT_SELECT,
        });
        if (!user.spirit_animal) {
          const spirit = computeSpirit(user.id);
          await prisma.user.update({ where: { id: user.id }, data: spirit });
          user = { ...user, ...spirit };
        }
        return { ...user, session_id };
      }
    }

    let user = await prisma.user.upsert({
      where:  { clerk_user_id: data.clerk_user_id },
      update: { name: data.name, email: data.email, active_session_id: session_id },
      create: {
        clerk_user_id:     data.clerk_user_id,
        name:              data.name,
        email:             data.email,
        username:          data.username,
        avatar_id:         data.avatar_id,
        role:              "STUDENT",
        active_session_id: session_id,
      },
      select: SPIRIT_SELECT,
    });
    if (!user.spirit_animal) {
      const spirit = computeSpirit(user.id);
      await prisma.user.update({ where: { id: user.id }, data: spirit });
      user = { ...user, ...spirit };
    }
    return { ...user, session_id };
  },

  checkSession: async (user_id: number, session_id: string) => {
    const user = await prisma.user.findUnique({
      where:  { id: user_id },
      select: { active_session_id: true },
    });
    // Strict equality — if another device has logged in since this session started,
    // active_session_id will be a different UUID, so valid=false triggers a sign-out.
    return { valid: user?.active_session_id === session_id };
  },

  listUsers: () =>
    prisma.user.findMany({
      orderBy: { id: "desc" },
      select: { id: true, name: true, email: true, username: true, role: true, created_at: true },
      take: 200,
    }),

  listStudents: (email?: string) =>
    prisma.user.findMany({
      where: email
        ? { role: "STUDENT", onboarding_complete: true, email: { contains: email, mode: "insensitive" } }
        : { role: "STUDENT", onboarding_complete: true },
      orderBy: { id: "desc" },
      select: {
        id:         true,
        name:       true,
        email:      true,
        created_at: true,
        student_profile: {
          select: {
            grade: { select: { name: true } },
            school: {
              select: {
                name:     true,
                board:    { select: { name: true } },
                district: {
                  select: {
                    name:  true,
                    state: {
                      select: {
                        name:    true,
                        country: { select: { name: true } },
                      },
                    },
                  },
                },
              },
            },
            student_syllabi: {
              select: {
                syllabus: {
                  select: { subject: { select: { name: true } } },
                },
              },
            },
          },
        },
      },
      take: 300,
    }),

  listTeachers: (email?: string) =>
    prisma.user.findMany({
      where: email
        ? { role: "TEACHER", onboarding_complete: true, email: { contains: email, mode: "insensitive" } }
        : { role: "TEACHER", onboarding_complete: true },
      orderBy: { id: "desc" },
      select: {
        id:         true,
        name:       true,
        email:      true,
        created_at: true,
        teacher_school_assignments: {
          select: {
            id:     true,
            school: {
              select: {
                name:     true,
                district: {
                  select: {
                    name:  true,
                    state: {
                      select: {
                        name:    true,
                        country: { select: { name: true } },
                      },
                    },
                  },
                },
              },
            },
            teacher_syllabus_assignments: {
              select: {
                syllabus: {
                  select: {
                    grade:   { select: { name: true } },
                    subject: { select: { name: true } },
                  },
                },
              },
            },
          },
        },
      },
      take: 300,
    }),

  getUserByClerkId: (clerk_user_id: string) =>
    prisma.user.findFirst({
      where:  { clerk_user_id },
      select: { id: true, role: true },
    }),

  updateUser: (id: number, data: { role?: string; name?: string }) =>
    prisma.user.update({
      where:  { id },
      data:   {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.role !== undefined ? { role: data.role as "STUDENT" | "TEACHER" | "ADMIN" } : {}),
      },
      select: { id: true, name: true, email: true, username: true, role: true },
    }),

  getUserById: (id: number) =>
    prisma.user.findUnique({
      where:  { id },
      select: { id: true, role: true, onboarding_complete: true },
    }),

  deleteUser: async (id: number) => {
    return prisma.$transaction(async (tx) => {
      // Teacher assignments: children must go before the parent row
      const teacherAssignments = await tx.teacherSchoolAssignment.findMany({
        where:  { user_id: id },
        select: { id: true },
      });
      if (teacherAssignments.length > 0) {
        await tx.teacherSyllabusAssignment.deleteMany({
          where: { teacher_school_id: { in: teacherAssignments.map((a) => a.id) } },
        });
      }
      await tx.teacherSchoolAssignment.deleteMany({ where: { user_id: id } });

      // StudentSyllabus references StudentProfile.user_id — must precede StudentProfile
      await tx.studentSyllabus.deleteMany({ where: { user_id: id } });
      await tx.studentProfile.deleteMany({ where: { user_id: id } });

      // Practice & stats
      await tx.questionView.deleteMany({ where: { user_id: id } });
      await tx.practiceProgress.deleteMany({ where: { user_id: id } });
      await tx.practiceSession.deleteMany({ where: { user_id: id } });
      await tx.userDailyStat.deleteMany({ where: { user_id: id } });
      await tx.userOverallStat.deleteMany({ where: { user_id: id } });

      // Contest participation
      await tx.contestSubmission.deleteMany({ where: { user_id: id } });
      await tx.contestVote.deleteMany({ where: { user_id: id } });
      await tx.leaderboardSnapshot.deleteMany({ where: { user_id: id } });

      // Engagement
      await tx.subscription.deleteMany({ where: { user_id: id } });
      await tx.questionLike.deleteMany({ where: { user_id: id } });
      await (tx as any).subjectInterest.deleteMany({ where: { user_id: id } });

      // Soft-delete comments so replies in the same thread aren't orphaned
      await tx.questionComment.updateMany({ where: { user_id: id }, data: { is_active: false } });
      await tx.questionReport.updateMany({ where: { reported_by: id }, data: { reported_by: null } });
      await tx.questionReport.updateMany({ where: { reviewed_by: id }, data: { reviewed_by: null } });

      // Paper generation (teacher-only features; safe to run even if user has no rows)
      await tx.teacherQuestionUsage.deleteMany({ where: { teacher_id: id } });
      await tx.generatedPaper.deleteMany({ where: { teacher_id: id } });
      await tx.paperGenerationJob.deleteMany({ where: { teacher_id: id } });
      await tx.purchase.deleteMany({ where: { teacher_id: id } });

      return tx.user.delete({ where: { id } });
    });
  },

  completeStudentOnboarding: async (data: {
    user_id:             number;
    school_id:           number;
    grade_id:            number;
    subject_ids:         number[];
    medium_language_id?: number;
  }) => {
    // Find the school's board + district state to look up matching syllabi
    const school = await prisma.school.findUnique({
      where:  { id: data.school_id },
      select: { board_id: true, district: { select: { state_id: true } } },
    });

    // Use OR so CBSE (state_id=null) and state boards (state_id=stateX) both resolve correctly.
    // For CBSE: OR matches syllabi where state_id IS NULL.
    // For State Board Kerala: OR matches syllabi where state_id = Kerala's id.
    const stateId = school?.district?.state_id ?? null;
    const syllabi = school && data.subject_ids.length > 0
      ? await prisma.syllabus.findMany({
          where: {
            is_active:  true,
            board_id:   school.board_id,
            OR: [
              { state_id: null },
              ...(stateId !== null ? [{ state_id: stateId }] : []),
            ],
            grade_id:   data.grade_id,
            subject_id: { in: data.subject_ids },
          },
          select: { id: true },
        })
      : [];

    return prisma.$transaction(async (tx) => {
      // Upsert StudentProfile
      const mediumField = data.medium_language_id ? { medium_language_id: data.medium_language_id } : {};
      const profile = await tx.studentProfile.upsert({
        where:  { user_id: data.user_id },
        update: { school_id: data.school_id, grade_id: data.grade_id, ...mediumField },
        create: { user_id: data.user_id, school_id: data.school_id, grade_id: data.grade_id, ...mediumField },
      });

      // Replace StudentSyllabus entries
      await tx.studentSyllabus.deleteMany({ where: { user_id: data.user_id } });
      if (syllabi.length > 0) {
        await tx.studentSyllabus.createMany({
          data:           syllabi.map((s) => ({ user_id: data.user_id, syllabus_id: s.id })),
          skipDuplicates: true,
        });
      }

      // Mark onboarding complete + set role STUDENT
      const user = await tx.user.update({
        where:  { id: data.user_id },
        data:   { onboarding_complete: true, role: "STUDENT" },
        select: { id: true, role: true, onboarding_complete: true },
      });

      return { user, profile };
    });
  },

  completeTeacherOnboarding: async (data: {
    user_id:               number;
    school_grade_subjects: { school_id: number; grade_id: number; subject_ids: number[] }[];
    medium_language_id?:   number;
  }) => {
    // ── Group entries by school ──────────────────────────────────────────────
    const bySchool = new Map<number, { grade_id: number; subject_ids: number[] }[]>();
    for (const sgs of data.school_grade_subjects) {
      if (!bySchool.has(sgs.school_id)) bySchool.set(sgs.school_id, []);
      bySchool.get(sgs.school_id)!.push({ grade_id: sgs.grade_id, subject_ids: sgs.subject_ids });
    }

    // ── Pre-fetch syllabi outside the transaction (read-only, avoids tx timeout) ──
    const schoolSyllabi = new Map<number, number[]>();
    for (const [school_id, gradeSubjects] of bySchool) {
      const school = await prisma.school.findUnique({
        where:  { id: school_id },
        select: { board_id: true, district: { select: { state_id: true } } },
      });
      const teacherStateId = school?.district?.state_id ?? null;
      const syllabusIds: number[] = [];
      if (school) {
        for (const gs of gradeSubjects) {
          if (gs.subject_ids.length > 0) {
            const found = await prisma.syllabus.findMany({
              where: {
                is_active:  true,
                board_id:   school.board_id,
                OR: [
                  { state_id: null },
                  ...(teacherStateId !== null ? [{ state_id: teacherStateId }] : []),
                ],
                grade_id:   gs.grade_id,
                subject_id: { in: gs.subject_ids },
              },
              select: { id: true },
            });
            syllabusIds.push(...found.map((s) => s.id));
          }
        }
      }
      schoolSyllabi.set(school_id, syllabusIds);
    }

    // ── Writes only — keep transaction short so it never times out ───────────
    return prisma.$transaction(async (tx) => {
      // Remove old assignments
      const oldAssignments = await tx.teacherSchoolAssignment.findMany({
        where:  { user_id: data.user_id },
        select: { id: true },
      });
      const oldIds = oldAssignments.map((a) => a.id);
      if (oldIds.length > 0) {
        await tx.teacherSyllabusAssignment.deleteMany({ where: { teacher_school_id: { in: oldIds } } });
        await tx.teacherSchoolAssignment.deleteMany({ where: { user_id: data.user_id } });
      }

      for (const [school_id] of bySchool) {
        const assignment = await tx.teacherSchoolAssignment.create({
          data: {
            user_id:  data.user_id,
            school_id,
            ...(data.medium_language_id ? { medium_language_id: data.medium_language_id } : {}),
          },
        });

        const syllabusIds = schoolSyllabi.get(school_id) ?? [];
        if (syllabusIds.length > 0) {
          await tx.teacherSyllabusAssignment.createMany({
            data:           syllabusIds.map((id) => ({ teacher_school_id: assignment.id, syllabus_id: id })),
            skipDuplicates: true,
          });
        }
      }

      // Mark onboarding complete + set role TEACHER
      const user = await tx.user.update({
        where:  { id: data.user_id },
        data:   { onboarding_complete: true, role: "TEACHER" },
        select: { id: true, role: true, onboarding_complete: true },
      });

      return { user };
    });
  },
};
