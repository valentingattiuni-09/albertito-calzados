/**
 * Tienda con el back office todavía sin cargar (sin productos, sin secciones, Configuración vacía): se muestra la tienda normal,
 * y la página «Estamos actualizando la tienda» solo cuando no se sabe qué hay.
 *   npm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CATALOG_SOON_MESSAGE, instagramHandle, placeLine, showStoreUnavailable, whatsappDigits } from "../src/lib/store-text.ts";

describe("página «Estamos actualizando la tienda»", () => {
  it("con el back office y el menú desconocido (build sin API: null) sí", () => {
    assert.equal(showStoreUnavailable(true, null), true);
  });
  it("con el back office y la API diciendo que no hay secciones ([]) NO: tienda normal", () => {
    assert.equal(showStoreUnavailable(true, []), false);
  });
  it("con secciones, o en modo demo (sin consultar el menú: undefined), nunca", () => {
    assert.equal(showStoreUnavailable(true, [{ id: "s1" }]), false);
    assert.equal(showStoreUnavailable(false, undefined), false);
    assert.equal(showStoreUnavailable(false, null), false);
  });
  it("el mensaje del catálogo vacío es el acordado", () => {
    assert.equal(CATALOG_SOON_MESSAGE, "Pronto vas a encontrar acá nuestros productos");
  });
});

describe("Configuración vacía, sin frases con huecos", () => {
  it("placeLine une solo las partes con texto", () => {
    assert.equal(placeLine("Edison 15", "Villa Mercedes", "San Luis"), "Edison 15, Villa Mercedes, San Luis");
    assert.equal(placeLine("Edison 15", "", "San Luis"), "Edison 15, San Luis");
    assert.equal(placeLine("", "  ", null, undefined), "");
    assert.equal(placeLine(" Edison 15 "), "Edison 15");
  });
  it("instagramHandle limpia @ y URL; vacío o inválido → vacío (sin «Seguinos en @»)", () => {
    assert.equal(instagramHandle("albertitocalzados"), "albertitocalzados");
    assert.equal(instagramHandle("@albertito.calzados"), "albertito.calzados");
    assert.equal(instagramHandle("https://www.instagram.com/albertito_calzados/?hl=es"), "albertito_calzados");
    assert.equal(instagramHandle(""), "");
    assert.equal(instagramHandle("@"), "");
    assert.equal(instagramHandle("no vale con espacios"), "");
    assert.equal(instagramHandle(undefined), "");
  });
  it("whatsappDigits deja solo los dígitos; sin número → vacío (sin botón a wa.me/)", () => {
    assert.equal(whatsappDigits("+54 9 2657 12-3456"), "5492657123456");
    assert.equal(whatsappDigits(""), "");
    assert.equal(whatsappDigits(null), "");
  });
});
