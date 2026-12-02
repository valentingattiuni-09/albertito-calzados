import type { Metadata } from "next";
import { Breadcrumb } from "@/components/catalog/Breadcrumb";
import { CatalogSoon } from "@/components/catalog/CatalogSoon";
import { Listing } from "@/components/catalog/Listing";
import { parseFilters } from "@/lib/catalog/filters";
import { getCatalog } from "@/lib/data/catalog";
import { getNavigation, getPaymentPromos, getSettings } from "@/lib/data/layout";

export const metadata: Metadata = {
  title: "Todos los productos",
  description: "Todo el calzado de Albertito Calzados. Cuotas sin interés y envíos a todo el país.",
  alternates: { canonical: "/productos" },
};

/** Todo el catálogo con la grilla y los filtros de siempre. Sin productos publicados todavía: «Pronto vas a encontrar acá nuestros productos». */
export default async function ProductsPage({ searchParams }: PageProps<"/productos">) {
  const [catalog, promos, nav, settings, sp] = await Promise.all([getCatalog(), getPaymentPromos(), getNavigation(), getSettings(), searchParams]);
  const filters = parseFilters(sp);
  const sections = nav.filter((s) => s.kind === "section").map((s) => ({ slug: s.slug, name: s.name, id: s.id }));

  return (
    <div className="py-6">
      <div className="mx-auto max-w-tienda px-4 lg:px-6">
        <Breadcrumb items={[{ name: "Productos", href: "/productos" }]} />
        <h1 className="mt-4 text-2xl font-bold uppercase sm:text-3xl">Todos los productos</h1>
      </div>
      {catalog.length === 0 ? (
        <CatalogSoon whatsappNumber={settings.whatsapp.number} className="mt-6" />
      ) : (
        <div className="mx-auto max-w-tienda px-4 lg:px-6">
          <Listing
            basePath="/productos"
            products={catalog}
            filters={filters}
            promos={promos}
            sections={sections}
          />
        </div>
      )}
    </div>
  );
}
