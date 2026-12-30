import assert from "node:assert/strict";
import { test } from "node:test";
import { menuSections } from "../src/lib/nav-menu.ts";

const nav = () => [
  { id: "h", kind: "section" as const, href: "/hombre", promo: { link: "/hombre/deportivo" }, children: [{ id: "hd", href: "/hombre/deportivo" }, { id: "hm", href: "/hombre/moda" }] },
  { id: "m", kind: "section" as const, href: "/mujer", promo: { link: "/mujer" }, children: [{ id: "mv", href: "/mujer/verano" }] },
  { id: "n", kind: "section" as const, href: "/ninos", promo: { link: "/producto/guillermina" }, children: [] },
  { id: "o", kind: "offers" as const, href: "/ofertas", promo: { link: "/ofertas?seccion=hombre" }, children: [] },
];

test("el bloque del menú se oculta si lleva a una sección o subsección sin productos", () => {
  const out = menuSections(nav(), [{ categoryIds: ["h", "hm"], onSale: false }]);
  assert.equal(out[0].promo, null); // /hombre/deportivo vacía, aunque Hombre tenga productos
  assert.equal(out[1].promo, null); // /mujer vacía
  assert.deepEqual(out[2].promo, { link: "/producto/guillermina" }); // no es una sección: no se toca
});

test("vuelve solo cuando la sección tiene productos", () => {
  const out = menuSections(nav(), [{ categoryIds: ["h", "hd"], onSale: false }, { categoryIds: ["mv"], onSale: false }]);
  assert.deepEqual(out[0].promo, { link: "/hombre/deportivo" });
  assert.deepEqual(out[1].promo, { link: "/mujer" }); // la sección cuenta los productos de sus subsecciones
});

test("«Ofertas por sección» se oculta sin productos en oferta y vuelve con el primero", () => {
  const sin = menuSections(nav(), [{ categoryIds: ["h"], onSale: false }]);
  assert.equal(sin[3].menuHidden, true);
  assert.equal(sin[3].promo, null);
  assert.equal(sin[0].menuHidden, false);
  const con = menuSections(nav(), [{ categoryIds: ["h"], onSale: true }]);
  assert.equal(con[3].menuHidden, false);
  assert.deepEqual(con[3].promo, { link: "/ofertas?seccion=hombre" });
});
