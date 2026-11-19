import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// CEP loads the panel from file://, where ES module scripts are blocked.
// Build a single classic (IIFE) script and strip module/crossorigin attributes.
const cepHtml = {
  name: "cep-html",
  enforce: "post",
  transformIndexHtml(html) {
    return html
      .replace(/<script type="module" crossorigin/g, "<script defer")
      .replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"');
  },
};

export default defineConfig({
  base: "./",
  plugins: [react(), cepHtml],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "chrome90",
    modulePreload: false,
    rollupOptions: {
      output: {
        format: "iife",
        inlineDynamicImports: true,
        entryFileNames: "assets/app.js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
});
