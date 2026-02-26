import { languagesRepository } from "./languages.repository.js";

export const languagesService = {
  getAll:    () => languagesRepository.getAll(),
  getActive: () => languagesRepository.getActive(),

  create: (name: string, native_name: string, code: string) => {
    const t = (s: string) => s.trim();
    if (!t(name) || !t(native_name) || !t(code)) throw new Error("name, native_name, and code are required");
    return languagesRepository.create({ name: t(name), native_name: t(native_name), code: t(code).toLowerCase() });
  },

  update: (id: number, data: any) => languagesRepository.update(id, data),
};
