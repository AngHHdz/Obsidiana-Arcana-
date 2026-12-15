import { defineConfig } from "vite";

export default defineConfig({
  // El nombre del repositorio forma parte de la ruta de GitHub Pages.
  base: "/Obsidiana-Arcana-/",
  server: { host: "0.0.0.0", port: 5173 },
  build: { target: "es2022" }
});