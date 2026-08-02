import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const LOCALES = ["es", "en", "pt", "fr", "de", "zh", "jp"];
const DEFAULT_LOCALE = "en";

function getLocaleFromRequest(request: NextRequest): string {
  const cookieLocale = request.cookies.get("NEXT_LOCALE")?.value;
  if (cookieLocale && LOCALES.includes(cookieLocale)) {
    return cookieLocale;
  }

  const acceptLanguage = request.headers.get("accept-language") || "";
  for (const lang of LOCALES) {
    if (acceptLanguage.toLowerCase().includes(lang)) {
      return lang;
    }
  }

  return DEFAULT_LOCALE;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const pathnameLocale = LOCALES.find(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (!pathnameLocale) {
    const locale = getLocaleFromRequest(request);
    const redirectUrl = new URL(`/${locale}${pathname === "/" ? "" : pathname}`, request.url);

    redirectUrl.search = request.nextUrl.search;
    return NextResponse.redirect(redirectUrl);
  }

  const sessionCookie =
    request.cookies.get("authjs.session-token")?.value ||
    request.cookies.get("__Secure-authjs.session-token")?.value;

  const isLoggedIn = !!sessionCookie;

  const pathnameWithoutLocale = pathname.replace(new RegExp(`^/${pathnameLocale}`), "") || "/";
  const isProtectedPath =
    pathnameWithoutLocale.startsWith("/dashboard") ||
    pathnameWithoutLocale.startsWith("/escrow/create");

  if (isProtectedPath && !isLoggedIn) {
    return NextResponse.redirect(new URL(`/${pathnameLocale}/login`, request.url));
  }

  return NextResponse.next();
}

export default middleware;

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
