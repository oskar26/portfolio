import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  // relative paths work both on Vercel (root) and on GitHub Pages (/portfolio/)
  base: "./",
  plugins: [react(), tailwindcss()],
  // the one large file is three.js, which loads after the page
  build: { chunkSizeWarningLimit: 700 },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
