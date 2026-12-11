import { NextResponse } from "next/server";

/**
 * Step 2 route guard stub (Next.js 16 proxy convention).
 * Always passes for now; wired to Auth.js session checks in Step 3b to redirect
 * unauthenticated visitors to /login.
 */
export function proxy() {
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/career-hub/:path*", "/coming-soon/:path*"],
};
