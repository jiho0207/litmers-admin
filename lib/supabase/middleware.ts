import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"
import type { Session, SupabaseClient } from "@supabase/supabase-js"

import { getSupabaseAnonKey, getSupabasePublicUrl } from "./env"
import type { Database } from "./types.gen"

const SECURE_COOKIE = process.env.NODE_ENV === "production"

const cookieOptions = {
  lifetime: 60 * 60 * 24 * 7,
  sameSite: "lax" as const,
  path: "/",
  secure: SECURE_COOKIE,
}

type MiddlewareResult = {
  response: NextResponse
  supabase: SupabaseClient<Database>
  session: Session | null
}

export async function withSupabaseAuth(req: NextRequest): Promise<MiddlewareResult> {
  const res = NextResponse.next({
    request: {
      headers: req.headers,
    },
  })

  const supabase = createServerClient<Database>(getSupabasePublicUrl(), getSupabaseAnonKey(), {
    cookies: {
      get(name: string) {
        return req.cookies.get(name)?.value
      },
      set(name, value, options) {
        res.cookies.set({
          name,
          value,
          path: cookieOptions.path,
          sameSite: cookieOptions.sameSite,
          secure: cookieOptions.secure,
          ...options,
        })
      },
      remove(name, options) {
        res.cookies.set({
          name,
          value: "",
          path: cookieOptions.path,
          sameSite: cookieOptions.sameSite,
          secure: cookieOptions.secure,
          maxAge: 0,
          ...options,
        })
      },
    },
    cookieOptions,
    global: {
      headers: {
        "x-connection-pooled": "true",
      },
    },
  })

  // Touch the session early so that auth cookies remain fresh.
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error) {
    console.error("Supabase middleware auth error:", error)
  }

  return { response: res, supabase, session }
}

export async function enforceAuthenticatedRoute(req: NextRequest) {
  const { response, session } = await withSupabaseAuth(req)

  if (!session) {
    const redirectUrl = new URL("/auth/login", req.url)
    redirectUrl.searchParams.set("next", req.nextUrl.pathname)
    return NextResponse.redirect(redirectUrl)
  }

  return response
}
