/**
 * ¿A qué página del catálogo va una URL? (lo usa el proxy para el 404) y existencia de secciones y subsecciones según el menú de la API.
 *   npm test
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { catalogTarget, contentPageExists, OWN_PAGES, STATIC_FOLDERS } from "../src/lib/catalog-path.ts";
import { HELP_PAGES, LEGAL_PAGES } from "../src/lib/content/pages.ts";
import { createSectionPresence } from "../src/lib/backoffice/section-presence.ts";

const APP = new URL("../src/app/", import.meta.url).pathname;
const PUBLIC = new URL("../public/", import.meta.url).pathname;
const isGroup = (n: string) => n.startsWith("(") && n.endsWith(")");
const isDynamic = (n: string) => n.startsWith("[");
const dirs = (d: string) => readdirSync(d).filter((n) => statSync(join(d, n)).isDirectory());
const hasRoute = (d: string) => ["page.tsx", "page.ts", "route.ts", "route.tsx"].some((f) => existsSync(join(d, f)));
/** ¿Hay alguna página o ruta debajo (incluida la carpeta misma)? */
const hasRoutesBelow = (d: string): boolean => hasRoute(d) || dirs(d).some((n) => hasRoutesBelow(join(d, n)));
/** Carpetas de primer nivel de la URL (aplanando los grupos «(tienda)», «(panel)»…) */
function topLevel(d: string): string[] {
  return dirs(d).flatMap((n) => (isGroup(n) ? topLevel(join(d, n)) : [join(d, n)]));
}
/** ¿Tiene página propia a ese nivel (incluida la de un grupo adentro, como admin/(panel)/page.tsx)? */
const ownPage = (d: string): boolean => hasRoute(d) || dirs(d).some((n) => isGroup(n) && ownPage(join(d, n)));

describe("URLs del catálogo (proxy del 404)", () => {
  it("las listas coinciden con src/app y public/ (si agregás una ruta o carpeta fija, sumala en src/lib/catalog-path.ts)", () => {
    const fixed = topLevel(APP).filter((d) => !isDynamic(d.split("/").pop()!) && hasRoutesBelow(d));
    const own = fixed.filter(ownPage).map((d) => d.split("/").pop()!);
    const folders = [...fixed.map((d) => d.split("/").pop()!), ...dirs(PUBLIC)];
    assert.deepEqual([...OWN_PAGES].sort(), own.sort());
    assert.deepEqual([...STATIC_FOLDERS].filter((n) => n !== "_next").sort(), [...new Set(folders)].sort());
  });

  it("reconoce fichas, secciones y subsecciones", () => {
    assert.deepEqual(catalogTarget("/producto/samba"), { kind: "product", slug: "samba" });
    assert.deepEqual(catalogTarget("/producto/samba/"), { kind: "product", slug: "samba" });
    assert.deepEqual(catalogTarget("/no-existe"), { kind: "section", seccion: "no-existe" });
    assert.deepEqual(catalogTarget("/hombre"), { kind: "section", seccion: "hombre" });
    assert.deepEqual(catalogTarget("/hombre/deportivo"), { kind: "section", seccion: "hombre", subseccion: "deportivo" });
    assert.deepEqual(catalogTarget("/no-existe/x"), { kind: "section", seccion: "no-existe", subseccion: "x" });
    assert.deepEqual(catalogTarget("/ni%C3%B1os"), { kind: "section", seccion: "niños" });
    // Sin página propia a ese nivel: Next las manda a /[seccion]
    assert.deepEqual(catalogTarget("/producto"), { kind: "section", seccion: "producto" });
    assert.deepEqual(catalogTarget("/ayuda"), { kind: "section", seccion: "ayuda" });
  });

  it("páginas fijas de ayuda y legales: existen solo las de la lista del código", () => {
    const pages = { ayuda: HELP_PAGES, legales: LEGAL_PAGES };
    assert.deepEqual(catalogTarget("/ayuda/envios"), { kind: "content", folder: "ayuda", slug: "envios" });
    assert.deepEqual(catalogTarget("/legales/terminos"), { kind: "content", folder: "legales", slug: "terminos" });
    for (const slug of Object.keys(HELP_PAGES)) assert.ok(contentPageExists("ayuda", slug, pages), slug);
    for (const slug of Object.keys(LEGAL_PAGES)) assert.ok(contentPageExists("legales", slug, pages), slug);
    assert.ok(contentPageExists("ayuda", "envios", pages));
    assert.ok(!contentPageExists("legales", "terminos", pages));
    assert.ok(!contentPageExists("ayuda", "no-existe", pages));
    assert.ok(!contentPageExists("ayuda", "constructor", pages));
    assert.ok(!contentPageExists("legales", "envios", pages)); // la de ayuda no vale en legales
  });

  it("deja pasar rutas propias, archivos y lo demás", () => {
    for (const p of [
      "/", "/productos", "/checkout", "/buscar", "/cuenta", "/admin", "/contacto", "/nosotros", "/arrepentimiento",
      "/api/search", "/api/checkout", "/checkout/pagar", "/cuenta/x", "/_next/image",
      "/favicon.ico", "/sitemap.xml", "/robots.txt", "/icon.png", "/brand/logo.svg", "/demo/reel-1.svg", "/logos/x",
      "/hombre/deportivo/x", "/producto/samba/x", "//", "/%E0%A4%A",
    ]) {
      assert.equal(catalogTarget(p), null, p);
    }
  });
});

describe("existencia de secciones y subsecciones (menú de la API)", () => {
  const NAV = [
    { slug: "hombre", children: [{ slug: "deportivo" }, { slug: "urbano" }] },
    { slug: "ofertas", children: [] },
  ];

  function setup(respond: () => unknown, ttlMs = 60_000) {
    let t = 0;
    let calls = 0;
    const presence = createSectionPresence({
      get: async (path) => {
        assert.equal(path, "/store/navigation");
        calls++;
        const r = respond();
        if (r instanceof Error) throw r;
        return r;
      },
      ttlMs,
      now: () => t,
    });
    return { presence, calls: () => calls, advance: (ms: number) => (t += ms) };
  }

  it("existe o falta según el menú, con una sola lectura dentro del ttl", async () => {
    const { presence, calls } = setup(() => NAV);
    assert.equal(await presence("hombre"), "exists");
    assert.equal(await presence("ofertas"), "exists");
    assert.equal(await presence("hombre", "deportivo"), "exists");
    assert.equal(await presence("no-existe"), "missing");
    assert.equal(await presence("hombre", "no-existe"), "missing");
    assert.equal(await presence("no-existe", "deportivo"), "missing");
    assert.equal(calls(), 1);
  });

  it("si la API falla o responde algo raro, no decide nada y vuelve a preguntar", async () => {
    let r: unknown = new Error("sin conexión");
    const { presence, calls } = setup(() => r);
    assert.equal(await presence("no-existe"), "unknown");
    r = { error: "raro" };
    assert.equal(await presence("no-existe"), "unknown");
    r = NAV;
    assert.equal(await presence("no-existe"), "missing");
    assert.equal(calls(), 3);
  });

  it("vuelve a leer el menú vencido el ttl", async () => {
    let nav: unknown = NAV;
    const { presence, advance } = setup(() => nav);
    assert.equal(await presence("mujer"), "missing");
    nav = [...NAV, { slug: "mujer", children: [] }];
    advance(61_000);
    assert.equal(await presence("mujer"), "exists");
  });
});
