import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { configDefaults, defineConfig } from "vitest/config";

// Share-card tags and picture for the public demo only. The product build is
// unchanged: no external address, no extra file.
const demoBase = process.env.VITE_PUBLIC_DEMO === "true" ? process.env.PCD_BASE_PATH : undefined;
function demoShareCard(): Plugin {
  const url = `https://alexwang-engineering.github.io${demoBase ?? "/"}`;
  return {
    name: "pcd-demo-share-card",
    apply: "build",
    transformIndexHtml(html) {
      if (!demoBase) return html;
      const desc =
        "Public demo of a local-first project-controls app: delivery confidence, decisions needed, earned value against tolerance, key dates and early warnings, with a synthetic sample project.";
      const tags = [
        ["og:type", "website"],
        ["og:url", url],
        ["og:title", "Project Controls Dashboard"],
        ["og:description", desc],
        ["og:image", `${url}social-card.jpg`],
        ["og:image:width", "1440"],
        ["og:image:height", "900"],
        ["og:image:alt", "The Weekly position page: an Amber delivery-confidence rating with its reason, the decisions needed, and the evidence panel"],
      ].map(([k, v]) => `    <meta property="${k}" content="${v}" />`);
      tags.push('    <meta name="twitter:card" content="summary_large_image" />');
      return html.replace("    <title>", `${tags.join("\n")}\n    <title>`);
    },
    generateBundle() {
      if (!demoBase) return;
      this.emitFile({ type: "asset", fileName: "social-card.jpg", source: readFileSync("docs/media/tour/weekly-position.jpg") });
    },
  };
}


export default defineConfig({
  // "/" for the product; the Pages workflow sets "/project-controls-dashboard/" for the public demo.
  base: process.env.PCD_BASE_PATH ?? "/",
  plugins: [react(), demoShareCard()],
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
