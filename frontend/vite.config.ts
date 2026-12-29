import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

/** Précharge les polices et le premier aliment : le titre et les chiffres arrivent ensemble. */
const precharger: Plugin = {
  name: "precharger",
  transformIndexHtml: {
    order: "post",
    handler: (_html, { bundle }) =>
      Object.keys(bundle ?? {})
        .filter((f) => /(cherry-bomb-one-latin-400|m-plus-rounded-1c-latin-500)-normal.*\.woff2$/.test(f))
        .map((f) => ({ tag: "link", attrs: { rel: "preload", as: "font", type: "font/woff2", href: `/${f}`, crossorigin: true }, injectTo: "head" as const })),
  },
};

export default defineConfig({
  plugins: [react(), precharger],
  build: { chunkSizeWarningLimit: 900 }, // three.js, chargé à part une fois la page affichée
  test: { environment: "jsdom", globals: true, setupFiles: ["./src/test/preparer.ts"], css: false },
});
