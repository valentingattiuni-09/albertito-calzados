import { NotFoundContent } from "@/components/layout/NotFoundContent";
import { TiendaShell } from "@/components/layout/TiendaShell";

/**
 * 404 de las URLs que no coinciden con ninguna ruta, con el encabezado y el pie de la tienda. Sale con estado 404 de verdad (se decide al
 * rutear, antes de renderizar). El proxy manda acá las fichas de productos que no existen o no están a la venta (ver src/proxy.ts).
 */
export default function NotFound() {
  return (
    <TiendaShell>
      <NotFoundContent />
    </TiendaShell>
  );
}
