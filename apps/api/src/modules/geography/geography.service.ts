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
    return geographyRepository.updateCountry(id, data);
  }
};