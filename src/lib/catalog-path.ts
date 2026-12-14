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

/** Carpetas con páginas fijas del código (src/lib/content/pages.ts): lo que no está en la lista no existe, sin preguntar a la API */
export const CONTENT_FOLDERS = ["ayuda", "legales"] as const;
export type ContentFolder = (typeof CONTENT_FOLDERS)[number];

export type CatalogTarget =
  | { kind: "product"; slug: string }
  | { kind: "section"; seccion: string; subseccion?: string }
  | { kind: "content"; folder: ContentFolder; slug: string };

/** ¿Existe la página fija? `pages` son las listas de src/lib/content/pages.ts (se pasan para que esto no dependa de nada) */
export function contentPageExists(folder: ContentFolder, slug: string, pages: Record<ContentFolder, Record<string, unknown>>): boolean {
  return Object.hasOwn(pages[folder], slug); // hasOwn: «constructor» o «toString» no son páginas
}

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
  if (parts.length === 2 && (CONTENT_FOLDERS as readonly string[]).includes(first)) return { kind: "content", folder: first as ContentFolder, slug: second };
  if (parts.length === 1 && !OWN_PAGES.has(first)) return { kind: "section", seccion: first };
  if (parts.length === 2 && !STATIC_FOLDERS.has(first)) return { kind: "section", seccion: first, subseccion: second };
  return null; // ruta propia, o más de dos segmentos (sin ruta: Next ya responde 404)
}
