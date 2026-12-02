import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from "@/domain/locale";

const ADMIN_COOKIE = "ladee_admin";
/** Dashboard screens that are no longer shown (the overview, pages, menu and texts: they are edited on the site itself). */
const HIDDEN_ADMIN = /^\/admin(\/(pages|menu|texts)(\/.*)?)?\/?$/;

/** Old static-site files that moved. */
const OLD_PAGES: Record<string, string> = {
  "index.html": "/",
  "join.html": "/registry#participation-options",
  "additional-developmental-services.html": "/services",
};

/**
 * Every page lives under its language (/ar, /en, /fr).
 * - "/" and other addresses without a language go to the reader's last language (Arabic at first);
 * - the old static site's addresses ("treatments.html") go to their new place.
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // Dashboard: no language; without a session cookie, go to sign in (the API still checks every call).
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login" || pathname === "/admin/publish") return NextResponse.next();
    if (req.cookies.has(ADMIN_COOKIE)) {
      // The dashboard keeps only Join requests (and "Edit the website"); its other screens go there.
      if (HIDDEN_ADMIN.test(pathname)) return NextResponse.redirect(new URL("/admin/registry", req.url));
      return NextResponse.next();
    }
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }
  const first = pathname.split("/")[1] ?? "";
  if (isLocale(first)) {
    const res = NextResponse.next();
    if (req.cookies.get(LOCALE_COOKIE)?.value !== first) res.cookies.set(LOCALE_COOKIE, first, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return res;
  }
  const saved = req.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved) ? saved : DEFAULT_LOCALE;
  const file = pathname.slice(1);
  let target = pathname;
  if (file.endsWith(".html")) target = OLD_PAGES[file] ?? `/${file.replace(/\.html$/, "")}`;
  const [path, hash = ""] = target.split("#");
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${path === "/" ? "" : path}`;
  url.search = search;
  url.hash = hash ? `#${hash}` : "";
  return NextResponse.redirect(url, file.endsWith(".html") ? 308 : 307);
}

export const config = {
  matcher: ["/((?!api|_next|assets|styles|icon|apple-icon|favicon|sitemap.xml|robots.txt).*)"],
};
