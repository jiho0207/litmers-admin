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
    console.log("🔍 [getBrowserSupabaseClient] Creating new Supabase client...")
    try {
      validateRequiredSupabaseEnv()
      globalThis.__supabaseBrowserClient = createClient()
      console.log("✅ [getBrowserSupabaseClient] Supabase client created successfully")
    } catch (error) {
      console.error("❌ [getBrowserSupabaseClient] Failed to create client:", error)
      throw error
    }
  } else {
    console.log("🔍 [getBrowserSupabaseClient] Using existing Supabase client")
  }

  return globalThis.__supabaseBrowserClient
}

export async function getBrowserSession() {
  console.log("🔍 [getBrowserSession] Checking browser session...")
  const client = getBrowserSupabaseClient()
  const {
    data: { session },
    error,
  } = await client.auth.getSession()

  console.log("🔍 [getBrowserSession] Session check result:", {
    hasSession: !!session,
    userId: session?.user?.id || null,
    userEmail: session?.user?.email || null,
    expiresAt: session?.expires_at || null,
    error: error ? {
      message: error.message,
      status: error.status,
    } : null,
  })

  if (error) {
    console.error("❌ [getBrowserSession] Failed to fetch Supabase session on client:", error)
    return null
  }

  if (!session) {
    console.warn("⚠️ [getBrowserSession] No active session found")
  } else {
    console.log("✅ [getBrowserSession] Active session found")
  }

  return session
}
