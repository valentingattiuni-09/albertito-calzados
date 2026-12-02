import { WhatsAppIcon } from "@/components/ui/icons";
import { PAYMENTS_SOON_MESSAGE } from "@/lib/backoffice/checkout-map";
import { whatsappLink } from "@/lib/format";

/** Aviso cuando el back office no tiene ningún medio de pago activo: no se crea el pedido ni se reserva stock; se ofrece WhatsApp. */
export function PaymentsSoon({ whatsappNumber, className = "" }: { whatsappNumber?: string; className?: string }) {
  const number = (whatsappNumber ?? "").replace(/\D/g, "");
  return (
    <div role="note" className={`rounded-md bg-azul/5 p-4 ${className}`}>
      <p className="text-sm font-semibold">{PAYMENTS_SOON_MESSAGE}.</p>
      {number && (
        <a
          href={whatsappLink(number, "¡Hola! Quiero comprar un par.")}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex h-12 items-center justify-center gap-2 rounded-md bg-whatsapp text-sm font-bold text-blanco hover:bg-whatsapp-oscuro"
        >
          <WhatsAppIcon size={20} /> Escribinos por WhatsApp
        </a>
      )}
    </div>
  );
}
