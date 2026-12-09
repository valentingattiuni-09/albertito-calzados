/**
 * Contenido de la tienda con el back office (fase C): banners, «Mirá cómo quedan», barra superior, promos de cuotas y el aviso de cambios (/api/revalidate).
 *   npm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { safeInstagramUrl, safeLink, toHomeBanners, toHomeVideos, toPaymentPromos, toTopbar } from "../src/lib/backoffice/map.ts";
import type { ProductCard } from "../src/lib/data/types.ts";
import { secretMatches, TABLE_TAGS, TAGS } from "../src/lib/data/tags.ts";

// Como safeMediaUrl: un host no permitido se cambia por la imagen genérica
const media = (u: string | null | undefined) => (u ? (u.startsWith("https://media.albertito.test/") ? u : "/demo/sin-foto.svg") : null);

describe("banners del home", () => {
  it("fotos por el filtro de hosts, alt con el título de respaldo, sin video; uno con una foto de otro host (cambiada por la genérica) no se muestra", () => {
    const out = toHomeBanners(
      [
        { id: "b1", title: "Botas -30 %", alt: "", link: "/hombre/botas", imageDesktop: "https://media.albertito.test/img/a-banner.webp", imageMobile: "https://media.albertito.test/img/a-large.webp" },
        { id: "b2", title: "Otro host", alt: "x", link: null, imageDesktop: "https://otro.host/x.webp", imageMobile: "https://media.albertito.test/img/b-large.webp" },
      ],
      { media },
    );
    assert.deepEqual(out, [{ id: "b1", imageDesktop: "https://media.albertito.test/img/a-banner.webp", imageMobile: "https://media.albertito.test/img/a-large.webp", videoUrl: null, title: "Botas -30 %", alt: "Botas -30 %", link: "/hombre/botas" }]);
  });

  it("links: internos o https; nada de javascript:, data:, http ni //", () => {
    for (const ok of ["/ofertas", "/hombre/zapatillas?talle=40", "https://instagram.com/albertito"]) assert.equal(safeLink(ok), ok);
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "http://otro.sitio", "//evil.test", "hombre", ""]) assert.equal(safeLink(bad), null);
  });
});

describe("«Mirá cómo quedan»", () => {
  const M = "https://media.albertito.test/";
  const card = { name: "Bota Pampa", slug: "bota-pampa", price: 90000, basePrice: 100000, onSale: true, id: "x", isNew: false } as unknown as ProductCard;
  const products = new Map([[card.slug, card]]);
  const base = { alt: "Pampa para el frío", instagramUrl: null, productSlug: null };

  it("foto: portada por el filtro de hosts, sin video, el alternativo como texto; el producto se cruza por slug (si no está, sin producto)", () => {
    const out = toHomeVideos(
      [
        { ...base, id: "f1", type: "photo", videoUrl: null, coverUrl: `${M}img/a-cover.webp`, productSlug: "bota-pampa" },
        { ...base, id: "f2", type: "photo", videoUrl: `${M}vid/no.mp4`, coverUrl: `${M}img/b-cover.webp`, productSlug: "no-existe" },
      ],
      products,
      { media },
    );
    assert.deepEqual(out, [
      { id: "f1", source: "upload", mediaUrl: null, instagramUrl: null, thumbnail: `${M}img/a-cover.webp`, caption: "Pampa para el frío", product: { name: "Bota Pampa", slug: "bota-pampa", price: 90000, basePrice: 100000, onSale: true } },
      { id: "f2", source: "upload", mediaUrl: null, instagramUrl: null, thumbnail: `${M}img/b-cover.webp`, caption: "Pampa para el frío", product: null },
    ]);
  });

  it("video: el MP4 y la portada tienen que pasar TAL CUAL el filtro; si alguno no pasa, no se muestra", () => {
    const out = toHomeVideos(
      [
        { ...base, id: "v1", type: "video", videoUrl: `${M}vid/a.mp4`, coverUrl: `${M}img/a-cover.webp` },
        { ...base, id: "v2", type: "video", videoUrl: "https://otro.host/b.mp4", coverUrl: `${M}img/b-cover.webp` },
        { ...base, id: "v3", type: "video", videoUrl: null, coverUrl: `${M}img/c-cover.webp` },
        { ...base, id: "f3", type: "photo", videoUrl: null, coverUrl: "https://otro.host/c-cover.webp" },
      ],
      products,
      { media },
    );
    assert.deepEqual(out.map((v) => [v.id, v.mediaUrl]), [["v1", `${M}vid/a.mp4`]]);
  });

  it("link de Instagram: solo la forma que guarda el back office; lo demás se descarta", () => {
    for (const ok of ["https://www.instagram.com/reel/C1a2B3c4D5e/", "https://www.instagram.com/p/AbC-12_x/", "https://www.instagram.com/tv/xyz/"]) assert.equal(safeInstagramUrl(ok), ok);
    for (const bad of ["http://www.instagram.com/reel/abc/", "https://instagram.com.evil.test/reel/abc/", "https://www.instagram.com/albertito/", "javascript:alert(1)", "https://www.instagram.com/reel/abc/?x=1", "", null]) {
      assert.equal(safeInstagramUrl(bad), null);
    }
    const [v] = toHomeVideos([{ ...base, id: "f", type: "photo", videoUrl: null, coverUrl: `${M}img/a-cover.webp`, instagramUrl: "https://www.instagram.com/reel/abc/" }], products, { media });
    assert.equal(v.instagramUrl, "https://www.instagram.com/reel/abc/");
  });
});

describe("barra superior y promos", () => {
  it("mensajes con su link filtrado", () => {
    assert.deepEqual(toTopbar([{ id: "t1", text: "Envío gratis", link: "/envios" }, { id: "t2", text: "Malo", link: "javascript:x" }]), [
      { id: "t1", text: "Envío gratis", link: "/envios" },
      { id: "t2", text: "Malo", link: null },
    ]);
  });
  it("promos: la forma de la tienda tal cual (salen de los planes de cuotas del back office)", () => {
    const p = { id: "p1", provider: "visa", label: "Visa", installments: 6, interestFree: true, minAmount: 50001, logoUrl: null, showInTopbar: true };
    assert.deepEqual(toPaymentPromos([p]), [p]);
  });
});

describe("aviso de cambios (/api/revalidate)", () => {
  it("el secreto se compara en tiempo constante; sin secreto configurado o sin cabecera, nada pasa", () => {
    const s = "secreto-del-aviso-de-prueba-0123456789-abcdef";
    assert.equal(secretMatches(s, s), true);
    assert.equal(secretMatches(s, `${s}x`), false);
    assert.equal(secretMatches(s, s.slice(0, -1)), false);
    assert.equal(secretMatches(s, null), false);
    assert.equal(secretMatches(undefined, s), false);
    assert.equal(secretMatches("", ""), false);
  });
  it("las tablas que avisa el back office invalidan su caché (payment_plans → promos)", () => {
    assert.deepEqual(TABLE_TAGS.payment_plans, [TAGS.promos]);
    assert.deepEqual(TABLE_TAGS.home_banners, [TAGS.home]);
    assert.deepEqual(TABLE_TAGS.home_videos, [TAGS.home]);
    assert.deepEqual(TABLE_TAGS.topbar_messages, [TAGS.promos]);
    assert.ok(TABLE_TAGS.products.includes(TAGS.products));
    assert.ok(TABLE_TAGS.product_variants.includes(TAGS.products));
    assert.ok(TABLE_TAGS.categories.includes(TAGS.categories));
    assert.ok(TABLE_TAGS.settings.includes(TAGS.settings));
  });
});
