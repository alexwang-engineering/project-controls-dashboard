import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  // "/" for the product; the Pages workflow sets "/project-controls-dashboard/" for the public demo.
  base: process.env.PCD_BASE_PATH ?? "/",
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 4173,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
  test: {
    exclude: [...configDefaults.exclude, "e2e/**"],
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    // These integration-heavy UI files share finite CPU and IndexedDB capacity.
    // Serial files keep the release gate deterministic on the packaged-app host.
    fileParallelism: false,
    css: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/domain/**/*.ts", "src/features/**/*.tsx"],
    },
  },
});
