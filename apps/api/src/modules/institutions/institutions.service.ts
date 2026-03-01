import { prisma } from "@repo/database";
import { institutionsRepository } from "./institutions.repository.js";

// ─── helpers ──────────────────────────────────────────────────────────────────

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (__, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i]![j] = a[i - 1] === b[j - 1]
        ? dp[i - 1]![j - 1]!
        : 1 + Math.min(dp[i - 1]![j]!, dp[i]![j - 1]!, dp[i - 1]![j - 1]!);
    }
  }
  return dp[m]![n]!;
}

function fuzzyLookup<T>(
  key: string,
  exactMap: Map<string, T>,
  cache: Map<string, T | null>,
  threshold = 2
): T | null {
  const norm = normalize(key);
  const exact = exactMap.get(norm);
  if (exact) return exact;
  if (cache.has(norm)) return cache.get(norm)!;
  let best: T | null = null, bestDist = threshold + 1;
  for (const [k, v] of exactMap) {
    const d = levenshtein(norm, k);
    if (d < bestDist) { bestDist = d; best = v; }
  }
  cache.set(norm, bestDist <= threshold ? best : null);
  return bestDist <= threshold ? best : null;
}

export const institutionsService = {
  // ─── INSTITUTION ──────────────────────────────────────────────────────────────

  async getAdminInstitutions() {
    return institutionsRepository.getInstitutions();
  },

  async getPublicInstitutions() {
    return institutionsRepository.getActiveInstitutions();
  },

  async createInstitution(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return institutionsRepository.createInstitution(trimmed);
  },

  async updateInstitution(id: number, data: any) {
    return institutionsRepository.updateInstitution(id, data);
  },

  // ─── BOARD ───────────────────────────────────────────────────────────────────

  async getAdminBoards() {
    return institutionsRepository.getBoards();
  },

  async getPublicBoards() {
    return institutionsRepository.getActiveBoards();
  },

  async createBoard(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return institutionsRepository.createBoard(trimmed);
  },

  async updateBoard(id: number, data: any) {
    return institutionsRepository.updateBoard(id, data);
  },

  // ─── GRADE ───────────────────────────────────────────────────────────────────

  async getAdminGrades() {
    return institutionsRepository.getGrades();
  },

  async getPublicGrades() {
    return institutionsRepository.getActiveGrades();
  },

  async createGrade(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return institutionsRepository.createGrade(trimmed);
  },

  async updateGrade(id: number, data: any) {
    return institutionsRepository.updateGrade(id, data);
  },

  // ─── SCHOOL ──────────────────────────────────────────────────────────────────

  async getAdminSchools(board_id?: number, district_id?: number, state_id?: number, country_id?: number, search?: string) {
    return institutionsRepository.getSchools(board_id, district_id, state_id, country_id, search);
  },

  async getPublicSchools(board_id?: number, district_id?: number, state_id?: number, country_id?: number) {
    return institutionsRepository.getActiveSchools(board_id, district_id, state_id, country_id);
  },

  async createSchool(name: string, board_id: number, district_id: number) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return institutionsRepository.createSchool(trimmed, board_id, district_id);
  },

  async updateSchool(id: number, data: any) {
    return institutionsRepository.updateSchool(id, data);
  },

  // ─── SUGGEST / PENDING / APPROVE ─────────────────────────────────────────

  async suggestSchool(name: string, board_id: number, district_id: number) {
    const clean = name.trim().replace(/\s+/g, " ").replace(/[<>"'`;]/g, "");
    if (!clean) throw new Error("Name required");
    return institutionsRepository.suggestSchool(clean, board_id, district_id);
  },

  getPendingSchools: () => institutionsRepository.getPendingSchools(),

  approveSchool: (id: number) => institutionsRepository.approveSchool(id),

  // ─── BULK UPLOAD (schools) ────────────────────────────────────────────────

  async bulkUploadSchools(
    rows: Array<{ school: string; board: string; district: string }>
  ) {
    const stats: {
      schools:       { inserted: number; skipped: number };
      skippedRows:   number;
      fuzzyMatches:  Array<{ row: number; input: string; matched: string }>;
      errors:        Array<{ row: number; reason: string }>;
    } = { schools: { inserted: 0, skipped: 0 }, skippedRows: 0, fuzzyMatches: [], errors: [] };

    // 1. Load all boards and districts into memory (2 queries total).
    const [allBoards, allDistricts] = await Promise.all([
      prisma.board.findMany({ select: { id: true, name: true } }),
      prisma.district.findMany({ select: { id: true, name: true } }),
    ]);

    const boardMap    = new Map(allBoards.map(b    => [normalize(b.name), b]));
    const districtMap = new Map(allDistricts.map(d => [normalize(d.name), d]));
    const boardCache    = new Map<string, typeof allBoards[number]    | null>();
    const districtCache = new Map<string, typeof allDistricts[number] | null>();

    // 2. Resolve each row using in-memory lookups + fuzzy fallback.
    type Candidate = { schoolName: string; boardId: number; districtId: number };
    const candidates: Candidate[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row          = rows[i]!;
      const schoolName   = row.school?.trim();
      const boardName    = row.board?.trim();
      const districtName = row.district?.trim();

      if (!schoolName || !boardName || !districtName) { stats.skippedRows++; continue; }

      const board    = fuzzyLookup(boardName,    boardMap,    boardCache);
      const district = fuzzyLookup(districtName, districtMap, districtCache);

      if (!board && !district) {
        stats.errors.push({ row: i + 2, reason: `Board "${boardName}" and district "${districtName}" not found` });
        stats.skippedRows++;
        continue;
      }
      if (!board) {
        stats.errors.push({ row: i + 2, reason: `Board "${boardName}" not found` });
        stats.skippedRows++;
        continue;
      }
      if (!district) {
        stats.errors.push({ row: i + 2, reason: `District "${districtName}" not found` });
        stats.skippedRows++;
        continue;
      }

      // Track fuzzy matches for the report.
      if (normalize(boardName) !== normalize(board.name)) {
        stats.fuzzyMatches.push({ row: i + 2, input: boardName, matched: board.name });
      }
      if (normalize(districtName) !== normalize(district.name)) {
        stats.fuzzyMatches.push({ row: i + 2, input: districtName, matched: district.name });
      }

      candidates.push({ schoolName, boardId: board.id, districtId: district.id });
    }

    if (candidates.length === 0) return stats;

    // 3. Fetch existing schools for matched districts in one query.
    const districtIds = [...new Set(candidates.map(c => c.districtId))];
    const existing = await prisma.school.findMany({
      where:  { district_id: { in: districtIds } },
      select: { name: true, board_id: true, district_id: true },
    });
    const existingSet = new Set(existing.map(s => `${s.name}|${s.board_id}|${s.district_id}`));

    // 4. Split into new vs duplicate.
    const toInsert = candidates.filter(
      c => !existingSet.has(`${c.schoolName}|${c.boardId}|${c.districtId}`)
    );
    stats.schools.skipped = candidates.length - toInsert.length;

    // 5. Batch-insert in chunks of 500.
    const CHUNK = 500;
    for (let i = 0; i < toInsert.length; i += CHUNK) {
      const chunk = toInsert.slice(i, i + CHUNK);
      const { count } = await prisma.school.createMany({
        data:           chunk.map(c => ({ name: c.schoolName, board_id: c.boardId, district_id: c.districtId })),
        skipDuplicates: true,
      });
      stats.schools.inserted += count;
    }

    return stats;
  },
};
