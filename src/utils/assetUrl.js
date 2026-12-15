// Centraliza las rutas públicas para que funcionen tanto en local como en GitHub Pages.
const BASE = import.meta.env.BASE_URL;

export function assetUrl(path) {
  return `${BASE}${String(path).replace(/^\/+/, "")}`;
}
