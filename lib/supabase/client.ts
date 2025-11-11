"use client"

import { createBrowserClient, type CookieOptions } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"

import { getSupabaseAnonKey, getSupabasePublicUrl, validateRequiredSupabaseEnv } from "./env"
import type { Database } from "./types.gen"

declare global {
  // eslint-disable-next-line no-var
  var __supabaseBrowserClient: SupabaseClient<Database> | undefined
}

const cookieOptions: CookieOptions = {
  lifetime: 60 * 60 * 24 * 7, // keep session cookies for a week
  sameSite: "lax",
  path: "/",
  secure: process.env.NODE_ENV === "production",
}

function createClient() {
  validateRequiredSupabaseEnv()

  return createBrowserClient<Database>(getSupabasePublicUrl(), getSupabaseAnonKey(), {
    cookieOptions,
  })
}

export function getBrowserSupabaseClient() {
  if (!globalThis.__supabaseBrowserClient) {
    globalThis.__supabaseBrowserClient = createClient()
  }

  return globalThis.__supabaseBrowserClient
}

export async function getBrowserSession() {
  const client = getBrowserSupabaseClient()
  const {
    data: { session },
    error,
  } = await client.auth.getSession()

  if (error) {
    console.error("Failed to fetch Supabase session on client:", error)
    return null
  }

  return session
}
