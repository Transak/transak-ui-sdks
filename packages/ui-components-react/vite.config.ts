import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// eslint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.*"],
    setupFiles: "vitest.setup.ts",
    reporters: ["dot"],
    coverage: {
      provider: "v8",
      all: true,
      include: ["src/**"],
      exclude: ["src/**/*.types.*", "src/**/*.test.*", "src/**/index.ts"],
      reporter: ["lcov"],
    },
  },
});
