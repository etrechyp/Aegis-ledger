import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Detectar la cookie de sesión de NextAuth (v5)
  const sessionCookie = 
    request.cookies.get("authjs.session-token")?.value || 
    request.cookies.get("__Secure-authjs.session-token")?.value;

  const isLoggedIn = !!sessionCookie;
  
  // Rutas que requieren autenticación obligatoria
  const isProtectedPath = pathname.startsWith("/dashboard") || pathname.startsWith("/escrow/create");

  if (isProtectedPath && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|login|register|$).*)"],
};
