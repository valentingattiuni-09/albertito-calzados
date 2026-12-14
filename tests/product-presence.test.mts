/**
 * ¿Existe la ficha? (lo usa el proxy para el 404 de /producto/[slug]): 404 de la API = "missing"; caída = "unknown" (nunca un 404 por una caída).
 *   npm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BackofficeNotFoundError, BackofficeUnavailableError } from "../src/lib/backoffice/http.ts";
import { createProductPresence } from "../src/lib/backoffice/product-presence.ts";

const isNotFound = (e: unknown) => e instanceof BackofficeNotFoundError;

function setup(respond: (path: string) => unknown, ttlMs = 60_000, max = 1000) {
  let t = 0;
  const calls: string[] = [];
  const presence = createProductPresence({
    get: async (path) => {
      calls.push(path);
      const r = respond(path);
      if (r instanceof Error) throw r;
      return r;
    },
    isNotFound,
    ttlMs,
    max,
    now: () => t,
  });
  return { presence, calls, advance: (ms: number) => (t += ms) };
}

describe("existencia de la ficha (proxy del 404)", () => {
  it("existe si la API devuelve la ficha; missing si responde 404", async () => {
    const { presence, calls } = setup((p) => (p.endsWith("/samba") ? { slug: "samba" } : new BackofficeNotFoundError(p)));
    assert.equal(await presence("samba"), "exists");
    assert.equal(await presence("botin-urbano-cuyo-hombre"), "missing");
    assert.deepEqual(calls, ["/store/products/samba", "/store/products/botin-urbano-cuyo-hombre"]);
  });

  it("si la API falla (caída, timeout, 5xx, clave) no decide nada, y no lo recuerda", async () => {
    let down = true;
    const { presence, calls } = setup((p) => (down ? new BackofficeUnavailableError("error 503", 503) : { slug: p }));
    assert.equal(await presence("samba"), "unknown");
    assert.equal(await presence("samba"), "unknown");
    down = false;
    assert.equal(await presence("samba"), "exists");
    assert.equal(calls.length, 3);
  });

  it("recuerda la respuesta durante el ttl y vuelve a preguntar después", async () => {
    let visible = false;
    const { presence, calls, advance } = setup((p) => (visible ? { slug: p } : new BackofficeNotFoundError(p)), 60_000);
    assert.equal(await presence("nuevo"), "missing");
    visible = true;
    advance(59_000);
    assert.equal(await presence("nuevo"), "missing");
    advance(2_000);
    assert.equal(await presence("nuevo"), "exists");
    assert.equal(calls.length, 2);
  });

  it("codifica el slug en la ruta y limita cuántos recuerda", async () => {
    const { presence, calls } = setup((p) => new BackofficeNotFoundError(p), 60_000, 2);
    await presence("a b/c");
    assert.equal(calls[0], "/store/products/a%20b%2Fc");
    await presence("x");
    await presence("y"); // sale «a b/c»
    await presence("x");
    await presence("a b/c");
    assert.equal(calls.length, 4);
  });
});
