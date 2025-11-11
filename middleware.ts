import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import { withSupabaseAuth } from "@/lib/supabase/middleware"

const PUBLIC_PATHS = ["/auth/login", "/auth/signup", "/auth/forgot-password", "/auth/reset-password"]

const isPublicRoute = (pathname: string) =>
  PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`)) ||
  pathname.startsWith("/_next") ||
  pathname.startsWith("/api/public") ||
  pathname.startsWith("/api/openapi.json") ||
  pathname.startsWith("/api-docs") ||
  pathname === "/"

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  const { response, session } = await withSupabaseAuth(request)

  if (isPublicRoute(pathname)) {
    return response
  }

  if (!session) {
    const redirectUrl = new URL("/auth/login", request.url)
    redirectUrl.searchParams.set("next", pathname)
    return NextResponse.redirect(redirectUrl)
  }

  return response
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
