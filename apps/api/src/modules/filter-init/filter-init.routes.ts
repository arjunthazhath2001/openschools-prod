import { Router, type Request, type Response } from "express";
import { cacheGet, cacheSet } from "../../config/redis.js";
import { academicService } from "../academic/academic.service.js";
import { geographyService } from "../geography/geography.service.js";
import { higherEducationService } from "../higher-education/higher-education.service.js";
import { institutionsService } from "../institutions/institutions.service.js";
import { competitiveExamsService } from "../competitive-exams/competitive-exams.service.js";

const router = Router();

const CACHE_KEY = "filter:init";

/**
 * GET /filter-init
 * Returns all dropdown data needed by the practice page filter sidebar in a
 * single request. Cached in Redis for 1 hour so subsequent visitors hit memory
 * instead of PostgreSQL.
 */
router.get("/", async (_req: Request, res: Response) => {
  const cached = await cacheGet(CACHE_KEY);
  if (cached) {
    res.setHeader("Content-Type", "application/json");
    res.send(cached);
    return;
  }

  const [
    syllabi,
    difficulties,
    boards,
    states,
    grades,
    subjects,
    competitiveExams,
    universities,
    institutions,
    programs,
    semesters,
  ] = await Promise.all([
    academicService.getSyllabi({ is_active: true }),
    academicService.getDifficultyLevels(),
    academicService.getPublicSchoolBoards(),
    geographyService.getPublicStates(),
    academicService.getPublicGrades(),
    academicService.getPublicSubjects(),
    competitiveExamsService.getPublicExams(),
    higherEducationService.getPublicUniversities(),
    institutionsService.getPublicInstitutions(),
    higherEducationService.getPublicPrograms(),
    higherEducationService.getPublicSemesters(),
  ]);

  const payload = {
    syllabi,
    difficulties,
    boards,
    states,
    grades,
    subjects,
    competitiveExams,
    universities,
    institutions,
    programs,
    semesters,
  };

  const json = JSON.stringify(payload);
  // No TTL — cache permanently. Invalidated explicitly when admin adds/updates
  // syllabi, boards, grades, subjects, or any other filter-related data.
  await cacheSet(CACHE_KEY, json, 0);

  res.setHeader("Content-Type", "application/json");
  res.send(json);
});

export default router;
