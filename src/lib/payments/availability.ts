"use client";

import { useCallback, useEffect, useState } from "react";
import { paymentsAvailable } from "@/lib/backoffice/checkout-map";

/**
 * ¿Se puede pagar online? Lo pregunta en vivo a /api/checkout/options (sin cache), así que cuando el back office activa un medio de pago
 * (por ejemplo, Mercado Pago con cargar-mp.sh) la tienda deja comprar sola, sin otro despliegue.
 * null = todavía no se sabe o no se pudo consultar (no se bloquea: el paso de pago tiene su propio aviso y reintento). Solo con el back office.
 */
export function usePaymentsAvailable(enabled: boolean): { available: boolean | null; refresh: () => void } {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
    if (!enabled) return;
    let cancel = false;
    fetch("/api/checkout/options?total=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((o: unknown) => !cancel && setAvailable(paymentsAvailable(o)))
      .catch(() => !cancel && setAvailable(null));
    return () => {
      cancel = true;
    };
  }, [enabled, tick]);
  return { available, refresh };
}
