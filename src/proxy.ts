import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { backoffice } from "@/lib/backoffice/client";
import { BackofficeNotFoundError } from "@/lib/backoffice/http";
import { createProductPresence } from "@/lib/backoffice/product-presence";
import { isBackoffice } from "@/lib/backoffice/source";

const PRODUCT_PATH = /^\/producto\/([^/]+)\/?$/;
// Ninguna ruta coincide con esta URL: Next responde 404 (de verdad, al rutear) con app/not-found.tsx
const NOT_FOUND_PATH = "/producto/_no-encontrado/404";

const productPresence = createProductPresence({ get: (path) => backoffice().get(path), isNotFound: (e) => e instanceof BackofficeNotFoundError });

/**
 * - Con el back office: /producto/[slug] de un producto que no existe o no está a la venta responde 404 antes de renderizar (con Cache
 *   Components la página ya mandó el 200 cuando llega a su notFound()). Si la API no responde, la página sigue su curso: nunca un 404 por una caída.
 * - Sin el back office: refresca la sesión de Supabase (cookies) en /admin y /cuenta. El control de rol (admin) se hace en el servidor de cada página del panel.
 */
export async function proxy(request: NextRequest) {
  // Con el back office, el panel /admin y la API /api/admin/* de la tienda no existen: el catálogo se administra en el back office
  const isAdminPath = request.nextUrl.pathname === "/admin" || request.nextUrl.pathname.startsWith("/admin/") || request.nextUrl.pathname.startsWith("/api/admin/");
  if (isBackoffice() && isAdminPath) return new NextResponse("No encontrado", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  if (isBackoffice()) {
    const slug = productSlug(request.nextUrl.pathname);
    if (slug && (await productPresence(slug)) === "missing") return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
    return NextResponse.next();
  }
  if (PRODUCT_PATH.test(request.nextUrl.pathname)) return NextResponse.next();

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

  const path = request.nextUrl.pathname;
  if (path.startsWith("/admin") && !path.startsWith("/admin/ingresar") && !data.user) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/ingresar";
    login.search = "";
    return NextResponse.redirect(login);
  }
  return response;
}

function productSlug(pathname: string): string | null {
  const m = PRODUCT_PATH.exec(pathname);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return null; // codificación rota: que la resuelva Next
  }
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/cuenta/:path*", "/api/admin/:path*", "/producto/:slug"],
};
