// Rutas públicas compatibles con GitHub Pages y servidor local, sin depender de Vite.
const BASE = window.location.pathname.startsWith("/Obsidiana-Arcana-/")
  ? "/Obsidiana-Arcana-/"
  : "/";

export function assetUrl(path) {
  return new URL(String(path).replace(/^\/+/, ""), window.location.origin + BASE).href;
}
