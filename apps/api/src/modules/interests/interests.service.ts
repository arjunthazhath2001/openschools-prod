import { prisma } from "@repo/database";
import { interestsRepository } from "./interests.repository.js";

async function resolveUserId(clerk_user_id: string): Promise<number | null> {
  const user = await prisma.user.findUnique({
    where: { clerk_user_id },
    select: { id: true },
  });
  return user?.id ?? null;
}

export const interestsService = {
  register: async (clerk_user_id: string, syllabus_id: number) => {
    const user_id = await resolveUserId(clerk_user_id);
    if (!user_id) throw new Error("User not found");
    return interestsRepository.register(user_id, syllabus_id);
  },

  remove: async (clerk_user_id: string, syllabus_id: number) => {
    const user_id = await resolveUserId(clerk_user_id);
    if (!user_id) throw new Error("User not found");
    return interestsRepository.remove(user_id, syllabus_id);
  },

  getStatus: async (clerk_user_id: string | undefined, syllabus_id: number) => {
    const count = await interestsRepository.getCount(syllabus_id);
    let has_interest = false;
    if (clerk_user_id) {
      const user_id = await resolveUserId(clerk_user_id);
      if (user_id) has_interest = await interestsRepository.hasInterest(user_id, syllabus_id);
    }
    return { count, has_interest };
  },

  adminGetAll: () => interestsRepository.adminGetAll(),
};
