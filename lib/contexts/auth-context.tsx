"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import type { Session, User } from "@supabase/supabase-js"

import { getBrowserSupabaseClient } from "@/lib/supabase/client"

const SESSION_TIMEOUT_MS = 24 * 60 * 60 * 1000
const REFRESH_BUFFER_MS = 5 * 60 * 1000

type LoginCredentials = {
  email: string
  password: string
}

type SignupCredentials = LoginCredentials & {
  metadata?: Record<string, unknown>
}

type AuthActionResult = {
  error?: string
}

type AuthContextValue = {
  session: Session | null
  user: User | null
  initializing: boolean
  isAuthenticated: boolean
  accessToken: string | null
  refreshToken: string | null
  sessionExpiresAt: number | null
  login: (credentials: LoginCredentials) => Promise<AuthActionResult>
  signup: (credentials: SignupCredentials) => Promise<AuthActionResult>
  logout: () => Promise<void>
  refreshSession: () => Promise<AuthActionResult>
  getValidAccessToken: () => Promise<string | null>
  requestPasswordReset: (email: string) => Promise<AuthActionResult>
  completePasswordReset: (password: string) => Promise<AuthActionResult>
  exchangeRecoveryCode: (code: string) => Promise<AuthActionResult>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [initializing, setInitializing] = useState(true)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState<string | null>(null)
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null)

  const syncSessionState = useCallback((nextSession: Session | null) => {
    setSession(nextSession)
    setUser(nextSession?.user ?? null)
    setAccessToken(nextSession?.access_token ?? null)
    setRefreshToken(nextSession?.refresh_token ?? null)

    if (nextSession) {
      const supabaseExpiry = nextSession.expires_at ? nextSession.expires_at * 1000 : null
      const enforcedExpiry = Date.now() + SESSION_TIMEOUT_MS
      setSessionExpiresAt(
        supabaseExpiry ? Math.min(supabaseExpiry, enforcedExpiry) : enforcedExpiry,
      )
    } else {
      setSessionExpiresAt(null)
    }
  }, [])

  const login = useCallback(async ({ email, password }: LoginCredentials) => {
    const supabase = getBrowserSupabaseClient()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      return { error: error.message }
    }

    syncSessionState(data.session ?? null)

    return {}
  }, [syncSessionState])

  const signup = useCallback(async ({ email, password, metadata }: SignupCredentials) => {
    const supabase = getBrowserSupabaseClient()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
        emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/auth/login` : undefined,
      },
    })

    if (error) {
      return { error: error.message }
    }

    if (data.session) {
      syncSessionState(data.session)
    }

    if (data.user) {
      const { error: approvalsError } = await supabase
        .from("approvals")
        .insert({
          user_id: data.user.id,
          status: "pending",
          match_type: "no_match",
          candidate_people_ids: [],
        })

      if (approvalsError) {
        console.error("Failed to create approval entry:", approvalsError)
        return { error: `Signup successful but failed to create approval: ${approvalsError.message}` }
      }
    }

    return {}
  }, [syncSessionState])

  const logout = useCallback(async () => {
    const supabase = getBrowserSupabaseClient()
    await supabase.auth.signOut()
    syncSessionState(null)
  }, [syncSessionState])

  const refreshSession = useCallback(async (): Promise<AuthActionResult> => {
    const supabase = getBrowserSupabaseClient()
    const { data, error } = await supabase.auth.refreshSession()

    if (error) {
      await supabase.auth.signOut()
      syncSessionState(null)
      return { error: error.message }
    }

    syncSessionState(data.session ?? null)
    return {}
  }, [syncSessionState])

  const requestPasswordReset = useCallback(async (email: string) => {
    const supabase = getBrowserSupabaseClient()
    const redirectTo =
      typeof window !== "undefined" ? `${window.location.origin}/auth/reset-password` : undefined
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    })

    if (error) {
      return { error: error.message }
    }

    return {}
  }, [])

  const completePasswordReset = useCallback(async (password: string) => {
    const supabase = getBrowserSupabaseClient()
    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      return { error: error.message }
    }

    return {}
  }, [])

  const exchangeRecoveryCode = useCallback(
    async (code: string) => {
      const supabase = getBrowserSupabaseClient()
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)

      if (error) {
        return { error: error.message }
      }

      syncSessionState(data.session ?? null)
      return {}
    },
    [syncSessionState],
  )

  useEffect(() => {
    const supabase = getBrowserSupabaseClient()

    let isMounted = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!isMounted) return
        syncSessionState(data.session ?? null)
      })
      .finally(() => {
        if (isMounted) {
          setInitializing(false)
        }
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!isMounted) return
      syncSessionState(newSession)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [syncSessionState])

  useEffect(() => {
    if (!sessionExpiresAt) {
      return
    }

    const now = Date.now()
    const refreshAt = sessionExpiresAt - REFRESH_BUFFER_MS

    if (refreshAt <= now) {
      void refreshSession()
      return
    }

    const refreshTimer = window.setTimeout(() => {
      void refreshSession()
    }, refreshAt - now)

    return () => window.clearTimeout(refreshTimer)
  }, [sessionExpiresAt, refreshSession])

  useEffect(() => {
    if (!sessionExpiresAt) {
      return
    }

    const now = Date.now()
    const timeout = sessionExpiresAt - now

    if (timeout <= 0) {
      void logout()
      return
    }

    const expiryTimer = window.setTimeout(() => {
      void logout()
    }, timeout)

    return () => window.clearTimeout(expiryTimer)
  }, [sessionExpiresAt, logout])

  const getValidAccessToken = useCallback(async () => {
    if (!sessionExpiresAt || !accessToken) {
      return null
    }

    const shouldRefresh = sessionExpiresAt - Date.now() <= REFRESH_BUFFER_MS

    if (shouldRefresh) {
      const result = await refreshSession()
      if (result.error) {
        return null
      }
      const { data } = await getBrowserSupabaseClient().auth.getSession()
      return data.session?.access_token ?? null
    }

    return accessToken
  }, [accessToken, sessionExpiresAt, refreshSession])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      initializing,
      isAuthenticated: Boolean(session),
      accessToken,
      refreshToken,
      sessionExpiresAt,
      login,
      signup,
      logout,
      refreshSession,
      getValidAccessToken,
      requestPasswordReset,
      completePasswordReset,
      exchangeRecoveryCode,
    }),
    [
      session,
      user,
      initializing,
      accessToken,
      refreshToken,
      sessionExpiresAt,
      login,
      signup,
      logout,
      refreshSession,
      getValidAccessToken,
      requestPasswordReset,
      completePasswordReset,
      exchangeRecoveryCode,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }

  return context
}
