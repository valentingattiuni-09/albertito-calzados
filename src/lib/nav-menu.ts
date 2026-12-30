/**
 * Menú de secciones (mega menú de escritorio): qué bloques promocionales se muestran.
 * Un bloque que lleva a una sección o subsección sin productos se oculta, y vuelve solo cuando la sección tiene productos.
 * Lo mismo el desplegable «Ofertas por sección» mientras no haya ningún producto en oferta.
 * Sin dependencias (se testea con node --test).
 */
type MenuChild = { id: string; href: string };
type MenuSection = { id: string; kind: "section" | "offers"; href: string; promo: { link: string } | null; children: MenuChild[]; menuHidden?: boolean };
type MenuProduct = { categoryIds: string[]; onSale: boolean };

const pathOf = (link: string) => (link.split(/[?#]/)[0].replace(/\/+$/, "") || "/");

export function menuSections<S extends MenuSection>(sections: S[], products: MenuProduct[]): S[] {
  const withProducts = new Set(products.flatMap((p) => p.categoryIds));
  const anyOffer = products.some((p) => p.onSale);
  // Ruta → ¿tiene productos? Solo para las páginas de sección y subsección; cualquier otro destino (un producto, /productos…) no se toca
  const filled = new Map<string, boolean>();
  for (const s of sections) {
    filled.set(pathOf(s.href), s.kind === "offers" ? anyOffer : withProducts.has(s.id) || s.children.some((c) => withProducts.has(c.id)));
    for (const c of s.children) filled.set(pathOf(c.href), withProducts.has(c.id));
  }
  return sections.map((s) => ({
    ...s,
    promo: s.promo && filled.get(pathOf(s.promo.link)) === false ? null : s.promo,
    menuHidden: s.kind === "offers" && !anyOffer,
  }));
}
