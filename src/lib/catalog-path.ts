/**
 * ¿A qué página del catálogo va una URL? Lo usa el proxy para responder 404 antes de renderizar (ver src/proxy.ts).
 * Solo reconoce las URLs que Next mandaría a /producto/[slug], /[seccion] o /[seccion]/[subseccion]: las rutas fijas tienen prioridad
 * sobre las dinámicas, así que lo que tiene ruta propia (o es un archivo) se deja pasar sin preguntar nada.
 * Sin dependencias (se testea con node --test; la prueba controla que las listas coincidan con src/app y public/).
 */

/** URLs de un segmento con página o ruta propia (todo lo demás de un segmento cae en /[seccion]) */
export const OWN_PAGES = new Set(["admin", "arrepentimiento", "buscar", "checkout", "contacto", "cuenta", "nosotros", "productos"]);

/** Carpetas fijas de src/app y de public/ con algo debajo: con ellas como primer segmento, dos segmentos NO van a /[seccion]/[subseccion] */
export const STATIC_FOLDERS = new Set([
  ...OWN_PAGES,
  "api",
  "ayuda",
  "legales",
  "producto",
  // public/
  "brand",
  "demo",
  "logos",
  // de Next
  "_next",
]);

export type CatalogTarget = { kind: "product"; slug: string } | { kind: "section"; seccion: string; subseccion?: string };

export function catalogTarget(pathname: string): CatalogTarget | null {
  let parts: string[];
  try {
    parts = pathname.replace(/^\/+|\/+$/g, "").split("/").map(decodeURIComponent);
  } catch {
    return null; // codificación rota: que la resuelva Next
  }
  if (parts.some((p) => !p || p.includes("."))) return null; // raíz, «//» o archivos (favicon.ico, sitemap.xml, /brand/logo.svg…)
  const [first, second] = parts;
  if (parts.length === 2 && first === "producto") return { kind: "product", slug: second };
  if (parts.length === 1 && !OWN_PAGES.has(first)) return { kind: "section", seccion: first };
  if (parts.length === 2 && !STATIC_FOLDERS.has(first)) return { kind: "section", seccion: first, subseccion: second };
  return null; // ruta propia, o más de dos segmentos (sin ruta: Next ya responde 404)
}
