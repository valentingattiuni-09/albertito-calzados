/**
 * ¿La ficha /producto/[slug] existe? Lo usa el proxy para responder un 404 de verdad ANTES de renderizar: con Cache Components la
 * página manda el shell (y el 200) antes de saber si el producto existe, y un notFound() en la página ya no puede cambiar el estado.
 *  - "exists": la API devolvió la ficha (o, si está caída, la última copia buena del cliente HTTP).
 *  - "missing": la API respondió 404 (no existe, o no está publicado / a la venta).
 *  - "unknown": la API no respondió. No se decide nada: la página sigue su curso (y su error.tsx), nunca un 404 por una caída.
 * Sin dependencias (se testea con node --test): el lector y el reconocimiento del 404 se inyectan.
 */
export type ProductPresence = "exists" | "missing" | "unknown";

type Options = {
  get: (path: string) => Promise<unknown>;
  isNotFound: (e: unknown) => boolean;
  /** Cuánto se recuerda una respuesta de la API (por defecto 60 s, del orden de la caché de las fichas) */
  ttlMs?: number;
  /** Máximo de slugs recordados (los más viejos salen primero) */
  max?: number;
  now?: () => number;
};

export function createProductPresence({ get, isNotFound, ttlMs = 60_000, max = 1000, now = Date.now }: Options) {
  const memo = new Map<string, { value: Exclude<ProductPresence, "unknown">; until: number }>();

  return async function productPresence(slug: string): Promise<ProductPresence> {
    const hit = memo.get(slug);
    if (hit && hit.until > now()) return hit.value;

    let value: Exclude<ProductPresence, "unknown">;
    try {
      await get(`/store/products/${encodeURIComponent(slug)}`);
      value = "exists";
    } catch (e) {
      if (!isNotFound(e)) return "unknown"; // caída, timeout, 5xx, clave mal configurada: no se recuerda ni se decide
      value = "missing";
    }
    memo.delete(slug);
    if (memo.size >= max) memo.delete(memo.keys().next().value!);
    memo.set(slug, { value, until: now() + ttlMs });
    return value;
  };
}
