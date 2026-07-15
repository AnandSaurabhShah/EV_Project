import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/jwt";

const publicApiPrefixes = ["/api/auth"];
const publicPages = ["/login"];

function isProtectedPage(pathname: string) {
  if (publicPages.includes(pathname)) return false;
  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon")) return false;
  if (pathname.startsWith("/api")) return false;
  return true;
}

function isProtectedApi(pathname: string) {
  return pathname.startsWith("/api") && !publicApiPrefixes.some((prefix) => pathname.startsWith(prefix));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!isProtectedPage(pathname) && !isProtectedApi(pathname)) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    if (isProtectedApi(pathname)) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in to continue." } }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  try {
    const claims = await verifySession(token);
    const headers = new Headers(request.headers);
    headers.set("x-voltintel-user-id", claims.sub);
    headers.set("x-voltintel-role", claims.role);
    return NextResponse.next({ request: { headers } });
  } catch {
    if (isProtectedApi(pathname)) {
      return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Session expired." } }, { status: 401 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    const response = NextResponse.redirect(url);
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
