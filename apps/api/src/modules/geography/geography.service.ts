import { geographyRepository } from "./geography.repository.js";

export const geographyService = {
  async getAdminCountries() {
    return geographyRepository.getCountries();
  },

  async getPublicCountries() {
    return geographyRepository.getActiveCountries();
  },

  async createCountry(name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");

    return geographyRepository.createCountry(trimmed);
  },

  async updateCountry(id: number, data: any) {
    const result = await geographyRepository.updateCountry(id, data);
    if (typeof data.is_active === "boolean") {
      await geographyRepository.cascadeStatesByCountry(id, data.is_active);
      await geographyRepository.cascadeDistrictsByCountry(id, data.is_active);
    }
    return result;
  },

  // ─── STATE ───────────────────────────────────────────────────────────────

  async getAdminStates(country_id?: number) {
    return geographyRepository.getStates(country_id);
  },

  async getPublicStates(country_id?: number) {
    return geographyRepository.getActiveStates(country_id);
  },

  async createState(country_id: number, name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return geographyRepository.createState(country_id, trimmed);
  },

  async updateState(id: number, data: any) {
    const result = await geographyRepository.updateState(id, data);
    if (typeof data.is_active === "boolean") {
      await geographyRepository.cascadeDistrictsByState(id, data.is_active);
    }
    return result;
  },

  // ─── DISTRICT ────────────────────────────────────────────────────────────

  async getAdminDistricts(state_id?: number, search?: string, limit?: number) {
    return geographyRepository.getDistricts(state_id, search, limit);
  },

  async getPublicDistricts(state_id?: number) {
    return geographyRepository.getActiveDistricts(state_id);
  },

  async searchPublicSchools(search: string) {
    const trimmed = search?.trim() ?? "";
    if (trimmed.length < 2) return [];
    return geographyRepository.searchPublicSchools(trimmed, 20);
  },

  async createDistrict(state_id: number, name: string) {
    const trimmed = name?.trim();
    if (!trimmed) throw new Error("Name required");
    return geographyRepository.createDistrict(state_id, trimmed);
  },

  async updateDistrict(id: number, data: any) {
    return geographyRepository.updateDistrict(id, data);
  },

  // ─── BULK UPLOAD ──────────────────────────────────────────────────────────

  async bulkUploadGeography(
    rows: Array<{ country: string; state: string; district: string }>
  ) {
    const stats = {
      countries: { inserted: 0, skipped: 0 },
      states: { inserted: 0, skipped: 0 },
      districts: { inserted: 0, skipped: 0 },
    };

    // in-memory caches to avoid redundant DB lookups per upload
    const countryCache = new Map<string, number>(); // name → id
    const stateCache = new Map<string, number>();   // "countryId:name" → id

    for (const row of rows) {
      const countryName = row.country?.trim();
      const stateName = row.state?.trim();
      const districtName = row.district?.trim();

      if (!countryName || !stateName || !districtName) continue;

      // country
      let countryId = countryCache.get(countryName);
      if (!countryId) {
        const { record, created } = await geographyRepository.findOrCreateCountry(countryName);
        countryId = record.id;
        countryCache.set(countryName, countryId);
        if (created) stats.countries.inserted++;
        else stats.countries.skipped++;
      }

      // state
      const stateKey = `${countryId}:${stateName}`;
      let stateId = stateCache.get(stateKey);
      if (!stateId) {
        const { record, created } = await geographyRepository.findOrCreateState(countryId, stateName);
        stateId = record.id;
        stateCache.set(stateKey, stateId);
        if (created) stats.states.inserted++;
        else stats.states.skipped++;
      }

      // district
      const { created } = await geographyRepository.findOrCreateDistrict(stateId, districtName);
      if (created) stats.districts.inserted++;
      else stats.districts.skipped++;
    }

    return stats;
  },
};