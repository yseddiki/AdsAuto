import { NextResponse, type NextRequest } from "next/server";
import { auth0 } from "./lib/auth0";

export async function middleware(request: NextRequest) {
  if (auth0) return auth0.middleware(request);
  if (request.nextUrl.pathname.startsWith("/auth/")) {
    // Auth0 pas encore configuré : on renvoie vers la page de connexion (mode démo).
    return NextResponse.redirect(new URL("/connexion", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|favicon.svg|apple-touch-icon.png|icon-192.png|icon-512.png|manifest.webmanifest|sw.js|hors-ligne.html|brand/|sitemap.xml|robots.txt).*)"],
};
