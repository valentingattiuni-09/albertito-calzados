import "server-only";
import { createBackofficeHttp } from "./http";
import { isBackoffice } from "./source";

/**
 * Cliente de la API del back office. SOLO SERVIDOR: la clave (STORE_API_KEY) nunca llega al navegador
 * (no tiene prefijo NEXT_PUBLIC_ y este módulo importa "server-only").
 */
let http: ReturnType<typeof createBackofficeHttp> | null = null;
let check: ReturnType<typeof createBackofficeHttp> | null = null;

function config() {
  if (!isBackoffice()) throw new Error("El cliente del back office solo se usa con DATA_SOURCE=backoffice");
  const baseUrl = process.env.BACKOFFICE_API_URL;
  const apiKey = process.env.STORE_API_KEY;
  if (!baseUrl || !apiKey) throw new Error("Con DATA_SOURCE=backoffice hacen falta BACKOFFICE_API_URL y STORE_API_KEY");
  return { baseUrl, apiKey, timeoutMs: Number(process.env.BACKOFFICE_TIMEOUT_MS) || 4000 };
}

export function backoffice() {
  if (!http) http = createBackofficeHttp({ ...config(), retries: 2 });
  return http;
}

/**
 * Para el proxy del 404: sin copia de respaldo (si la API no responde, tira error y el proxy no decide nada) y con espera corta
 * (como mucho 2 s por intento y un reintento), para no demorar la página cuando la API está caída.
 */
export function backofficeCheck() {
  if (!check) {
    const c = config();
    check = createBackofficeHttp({ ...c, timeoutMs: Math.min(c.timeoutMs, 2000), retries: 1, staleOnError: false });
  }
  return check;
}
