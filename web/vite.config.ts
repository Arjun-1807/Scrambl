import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:3001" },
  },
  worker: { format: "es" },
  optimizeDeps: { exclude: ["cubing"] },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 3000,
    // cubing.js runs its scramble solver in a module worker, and that worker goes through Vite's
    // dynamic-import helper. Workers have no `document`, so (1) no preload lists, which the helper
    // handles via document, and (2) the helper in its own chunk, not in the app entry (React,
    // document access). Otherwise the worker fails to start in production builds and scrambles
    // hang on "Generating scramble…" (dev mode doesn't bundle, so it worked locally).
    modulePreload: false,
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes("vite/preload-helper") ? "preload-helper" : undefined),
      },
    },
  },
});
