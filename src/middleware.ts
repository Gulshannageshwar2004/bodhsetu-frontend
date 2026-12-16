import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const secretPath = (process.env.ADMIN_SECRET_PATH || "")
    .trim()
    .replace(/^\/+|\/+$/g, "");

  // Jab tak Vercel par env variable set nahi hota, normal chalne do
  if (!secretPath) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const lowerPath = pathname.toLowerCase();

  // 1. Direct /admin ya /Admin ko strictly 404 bana do
  if (lowerPath === "/admin" || lowerPath.startsWith("/admin/")) {
    const notFoundUrl = request.nextUrl.clone();
    notFoundUrl.pathname = "/__not_found__";
    return NextResponse.rewrite(notFoundUrl, { status: 404 });
  }

  // 2. Secret URL (/app/xxxx ya /app/xxxx/invite) ko chhup kar /admin par chalao
  if (pathname === `/${secretPath}` || pathname.startsWith(`/${secretPath}/`)) {
    const internalUrl = request.nextUrl.clone();
    internalUrl.pathname = pathname.replace(`/${secretPath}`, "/admin");
    const response = NextResponse.rewrite(internalUrl);
    // Google search mein kabhi index na ho
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
