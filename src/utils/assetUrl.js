// Compatible con Vite y con la carga directa de módulos desde GitHub Pages.
const BASE = import.meta.env?.BASE_URL || "/Obsidiana-Arcana-/";

export function assetUrl(path) {
  const cleanPath = String(path).replace(/^\/+/, "");
  return `${BASE.replace(/\/?$/, "/")}${cleanPath}`;
}
