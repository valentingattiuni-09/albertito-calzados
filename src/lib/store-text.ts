/**
 * Reglas puras para una tienda que todavía no tiene todo cargado en el back office (sin productos, sin secciones o con la
 * Configuración vacía). Sin dependencias: se testean con node --test (tests/store-empty.test.mts).
 */

/** Donde iría el catálogo, mientras el back office no tenga productos publicados. */
export const CATALOG_SOON_MESSAGE = "Pronto vas a encontrar acá nuestros productos";

/**
 * La página «Estamos actualizando la tienda» va SOLO cuando no se sabe qué hay: el build corrió sin la API y todavía no se pudo leer
 * (`nav === null`). Una lista vacía es una respuesta real de la API (todavía no hay secciones) y la tienda se muestra normal.
 */
export function showStoreUnavailable(backoffice: boolean, nav: readonly unknown[] | null | undefined): boolean {
  return backoffice && nav === null;
}

/** Une las partes que tienen texto: ("Edison 15", "", "San Luis") → "Edison 15, San Luis"; todas vacías → "". */
export function placeLine(...parts: (string | null | undefined)[]): string {
  return parts
    .map((p) => (p ?? "").trim())
    .filter(Boolean)
    .join(", ");
}

/** Usuario de Instagram limpio ("@albertito", "https://instagram.com/albertito/" → "albertito"); sin dato → "". */
export function instagramHandle(raw: string | null | undefined): string {
  const s = (raw ?? "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@+/, "").replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(s) ? s : "";
}

/** Solo los dígitos del número de WhatsApp; sin número no se muestra ningún botón. */
export function whatsappDigits(raw: string | null | undefined): string {
  return (raw ?? "").replace(/\D/g, "");
}
