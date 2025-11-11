// Next.js requires static access to process.env for build-time replacement
// Dynamic key access (process.env[key]) doesn't work in client/edge runtime

const cache = new Map<string, string>()

function readEnvStatic(key: string, value: string | undefined, optional = false) {
  if (cache.has(key)) {
    return cache.get(key)
  }

  if (!value && !optional) {
    throw new Error(`Missing required environment variable: ${key}`)
  }

  if (value) {
    cache.set(key, value)
  }

  return value
}

export function getSupabasePublicUrl() {
  // Static access for Next.js build-time replacement
  return readEnvStatic("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL)!
}

export function getSupabaseAnonKey() {
  // Static access for Next.js build-time replacement
  return readEnvStatic("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!
}

export function getSupabaseServiceRoleKey() {
  // Static access - optional, only available on server
  return readEnvStatic("SUPABASE_SERVICE_ROLE_KEY", process.env.SUPABASE_SERVICE_ROLE_KEY, true)
}

export function getSupabaseProjectId() {
  // Static access - optional
  return readEnvStatic("SUPABASE_PROJECT_ID", process.env.SUPABASE_PROJECT_ID, true)
}

export function getSupabaseJwtSecret() {
  // Static access - optional
  return readEnvStatic("SUPABASE_JWT_SECRET", process.env.SUPABASE_JWT_SECRET, true)
}

export function validateRequiredSupabaseEnv() {
  // Validate by calling getters which use static access
  getSupabasePublicUrl()
  getSupabaseAnonKey()
}
