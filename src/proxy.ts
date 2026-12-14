import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { backofficeCheck } from "@/lib/backoffice/client";
import { BackofficeNotFoundError } from "@/lib/backoffice/http";
import { createProductPresence, type ProductPresence } from "@/lib/backoffice/product-presence";
import { createSectionPresence } from "@/lib/backoffice/section-presence";
import { isBackoffice } from "@/lib/backoffice/source";
import { catalogTarget, contentPageExists } from "@/lib/catalog-path";
import { HELP_PAGES, LEGAL_PAGES } from "@/lib/content/pages";

// Ninguna ruta coincide con esta URL: Next responde 404 (de verdad, al rutear) con app/not-found.tsx
const NOT_FOUND_PATH = "/producto/_no-encontrado/404";

const productPresence = createProductPresence({ get: (path) => backofficeCheck().get(path), isNotFound: (e) => e instanceof BackofficeNotFoundError });
const sectionPresence = createSectionPresence({ get: (path) => backofficeCheck().get(path) });

/**
 * - Con el back office: /producto/[slug], /[seccion], /[seccion]/[subseccion], /ayuda/[slug] y /legales/[slug] de algo que no existe (o no está a la venta) responden 404
 *   antes de renderizar (con Cache Components la página ya mandó el 200 cuando llega a su notFound()). Si la API no responde, la página
 *   sigue su curso: nunca un 404 por una caída. Las rutas propias y los archivos pasan sin preguntar (ver src/lib/catalog-path.ts).
 * - Sin el back office: refresca la sesión de Supabase (cookies) en /admin y /cuenta. El control de rol (admin) se hace en el servidor de cada página del panel.
 */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  // Con el back office, el panel /admin y la API /api/admin/* de la tienda no existen: el catálogo se administra en el back office
  const isAdminPath = path === "/admin" || path.startsWith("/admin/") || path.startsWith("/api/admin/");
  if (isBackoffice() && isAdminPath) return new NextResponse("No encontrado", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  if (isBackoffice()) {
    if ((await presence(path)) === "missing") return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
    return NextResponse.next();
  }
  // Sin el back office, la sesión solo se refresca donde se usa
  if (!isAdminPath && path !== "/cuenta" && !path.startsWith("/cuenta/")) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await supabase.auth.getUser();

  if (path.startsWith("/admin") && !path.startsWith("/admin/ingresar") && !data.user) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/ingresar";
    login.search = "";
    return NextResponse.redirect(login);
  }
  return response;
}

async function presence(pathname: string): Promise<ProductPresence | null> {
  const target = catalogTarget(pathname);
  if (!target) return null;
  if (target.kind === "content") return contentPageExists(target.folder, target.slug, { ayuda: HELP_PAGES, legales: LEGAL_PAGES }) ? "exists" : "missing";
  return target.kind === "product" ? productPresence(target.slug) : sectionPresence(target.seccion, target.subseccion);
}

export const config = {
  // Uno y dos segmentos: secciones, subsecciones y fichas (catalogTarget deja pasar las rutas propias y los archivos)
  matcher: ["/admin", "/admin/:path*", "/cuenta/:path*", "/api/admin/:path*", "/:seccion", "/:seccion/:subseccion"],
};
