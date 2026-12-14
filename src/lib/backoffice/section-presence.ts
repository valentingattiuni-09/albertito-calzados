import type { ProductPresence } from "./product-presence";

/**
 * ¿La sección (y la subsección) existe? Lo usa el proxy para el 404 de /[seccion] y /[seccion]/[subseccion], con la misma regla que las
 * fichas (ver product-presence.ts): "missing" solo si el menú de la API no la tiene; si la API no responde, "unknown" (nunca un 404 por una caída).
 * El menú entero se recuerda ttlMs (por defecto 60 s); las fallas no se recuerdan. Sin dependencias (se testea con node --test).
 */
type NavLike = { slug: string; children: { slug: string }[] }[];

type Options = {
  get: (path: string) => Promise<unknown>;
  ttlMs?: number;
  now?: () => number;
};

function isNav(v: unknown): v is NavLike {
  return Array.isArray(v) && v.every((s) => typeof s?.slug === "string" && Array.isArray(s.children) && s.children.every((c: { slug?: unknown }) => typeof c?.slug === "string"));
}

export function createSectionPresence({ get, ttlMs = 60_000, now = Date.now }: Options) {
  let memo: { nav: NavLike; until: number } | null = null;

  return async function sectionPresence(seccion: string, subseccion?: string): Promise<ProductPresence> {
    if (!memo || memo.until <= now()) {
      let nav: unknown;
      try {
        nav = await get("/store/navigation");
      } catch {
        return "unknown";
      }
      if (!isNav(nav)) return "unknown"; // respuesta rara: no se decide
      memo = { nav, until: now() + ttlMs };
    }
    const section = memo.nav.find((s) => s.slug === seccion);
    if (!section) return "missing";
    if (subseccion === undefined) return "exists";
    return section.children.some((c) => c.slug === subseccion) ? "exists" : "missing";
  };
}
