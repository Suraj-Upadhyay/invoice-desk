import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const pathTo = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: "frontend",
  envDir: "..",
  build: { outDir: "../dist", emptyOutDir: true },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": pathTo("./frontend/src"), "@shared": pathTo("./shared") },
  },
  server: { proxy: { "/api": "http://127.0.0.1:8080" } },
});
