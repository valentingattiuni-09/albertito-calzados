import { WhatsAppIcon } from "@/components/ui/icons";
import { whatsappLink } from "@/lib/format";
import { CATALOG_SOON_MESSAGE, whatsappDigits } from "@/lib/store-text";

/** Lugar del catálogo cuando el back office todavía no tiene productos publicados (home y /productos). */
export function CatalogSoon({ whatsappNumber, className = "" }: { whatsappNumber?: string; className?: string }) {
  const number = whatsappDigits(whatsappNumber);
  return (
    <section aria-label="Productos" className={`mx-auto max-w-tienda px-4 lg:px-6 ${className}`}>
      <div className="rounded-xl border border-azul/15 px-5 py-12 text-center sm:py-16">
        <p className="text-2xl font-bold uppercase sm:text-3xl">{CATALOG_SOON_MESSAGE}.</p>
        <p className="mt-3 text-gris-tinta">
          Estamos cargando los modelos. {number ? "Mientras tanto, escribinos y te ayudamos a encontrar tu par." : "Mientras tanto, pasá por el local."}
        </p>
        {number && (
          <a
            href={whatsappLink(number, "¡Hola! Quiero consultar por un par.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-md bg-whatsapp px-6 text-sm font-bold text-blanco hover:bg-whatsapp-oscuro"
          >
            <WhatsAppIcon size={20} /> Escribinos por WhatsApp
          </a>
        )}
      </div>
    </section>
  );
}
