import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // TypeScript + Node ESM projects write imports as `.js` at source level.
    // This tells Vitest: when resolving a `.js` import, also try `.ts` first.
    extensionAlias: {
      ".js": [".ts", ".js"],
    },
  },
  test: {
    environment: "node",
    include: ["src/__tests__/**/*.test.ts"],
  },
});
