import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic admin gate: bounce requests without a session cookie to the
 * login page. This is NOT the security boundary — every admin page and
 * Server Action verifies the cookie with Firebase Admin (lib/auth.ts).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  // Only redirect page loads. Server Action POSTs must reach the action, which
  // answers "Not authorized" itself — a redirect would look like a network error.
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  if (!request.cookies.has("__session")) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
