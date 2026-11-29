import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

const LALUAN_AWAM_TEPAT = new Set([
  "/",
  "/login",
  "/sw.js",
  "/manifest.webmanifest",
  "/manifest.json",
  "/favicon.ico",
]);

const AWALAN_AWAM = ["/auth", "/api", "/_next", "/ikon", "/icons"];

function adakahAsetStatik(pathname) {
  if (pathname.startsWith("/_next/")) return true;
  return /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|json|webmanifest|txt|woff|woff2)$/i.test(
    pathname
  );
}

function adakahLaluanAwam(pathname) {
  if (adakahAsetStatik(pathname)) return true;
  if (LALUAN_AWAM_TEPAT.has(pathname)) return true;
  return AWALAN_AWAM.some(
    (awalan) => pathname === awalan || pathname.startsWith(`${awalan}/`)
  );
}

export async function kemaskiniSesi(request) {
  const { pathname } = request.nextUrl;

  if (adakahAsetStatik(pathname)) {
    return NextResponse.next({ request });
  }

  let responsSupabase = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !kunci) {
    return responsSupabase;
  }

  const supabase = createServerClient(url, kunci, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(kukiUntukDitetapkan) {
        kukiUntukDitetapkan.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        responsSupabase = NextResponse.next({
          request,
        });
        kukiUntukDitetapkan.forEach(({ name, value, options }) =>
          responsSupabase.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user && pathname === "/login") {
    const urlPapan = request.nextUrl.clone();
    urlPapan.pathname = "/papan";
    urlPapan.search = "";
    return NextResponse.redirect(urlPapan);
  }

  if (!user && !adakahLaluanAwam(pathname)) {
    const urlLogin = request.nextUrl.clone();
    urlLogin.pathname = "/login";
    urlLogin.searchParams.set("seterusnya", pathname);
    return NextResponse.redirect(urlLogin);
  }

  return responsSupabase;
}