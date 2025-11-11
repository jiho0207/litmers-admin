"use server"

import { cookies, headers } from "next/headers"
import type { SupabaseClient } from "@supabase/supabase-js"
import { createClient } from "@supabase/supabase-js"
import { createServerClient, type CookieOptions } from "@supabase/ssr"
import { Agent as HttpsAgent } from "node:https"

import { getSupabaseAnonKey, getSupabasePublicUrl, getSupabaseServiceRoleKey } from "./env"
import type { Database } from "./types.gen"

const SECURE_COOKIE = process.env.NODE_ENV === "production"

const cookieOptions = {
  lifetime: 60 * 60 * 24 * 7,
  sameSite: "lax" as const,
  path: "/",
  secure: SECURE_COOKIE,
}

const httpsAgent = new HttpsAgent({
  keepAlive: true,
  maxSockets: 50,
})

const pooledFetch: typeof fetch = (input, init) => {
  if (typeof window !== "undefined") {
    return fetch(input, init)
  }

  return fetch(input, {
    ...init,
    // @ts-expect-error - `agent` is a valid Node fetch option
    agent: httpsAgent,
  })
}

export type SupabaseServerClient = SupabaseClient<Database>

export async function createScopedServerClient() {
  const cookieStore = await cookies()
  const requestHeaders = await headers()

  return createServerClient<Database>(getSupabasePublicUrl(), getSupabaseAnonKey(), {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
      set(name, value, options) {
        cookieStore.set({
          name,
          value,
          path: cookieOptions.path,
          sameSite: cookieOptions.sameSite,
          secure: cookieOptions.secure,
          ...options,
        })
      },
      remove(name, options) {
        cookieStore.set({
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
        ...(requestHeaders ? Object.fromEntries(requestHeaders.entries()) : {}),
        "x-connection-pooled": "true",
      },
      fetch: pooledFetch,
    },
  })
}

let serviceClient: SupabaseServerClient | null = null

export async function getServiceSupabaseClient() {
  if (serviceClient) {
    return serviceClient
  }

  const serviceRoleKey = getSupabaseServiceRoleKey()

  if (!serviceRoleKey) {
    // Fall back to a scoped client that uses the current request context when the service key
    // is unavailable (e.g. local dev environments). This still respects RLS policies while
    // allowing the API routes to function instead of throwing 500s.
    return createScopedServerClient()
  }

  serviceClient = createClient<Database>(getSupabasePublicUrl(), serviceRoleKey, {
    global: {
      fetch: pooledFetch,
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  return serviceClient
}

export async function getServerSession() {
  const supabase = await createScopedServerClient()
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error) {
    console.error("Failed to retrieve Supabase session on the server:", error)
    return null
  }

  return session
}
