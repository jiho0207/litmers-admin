"use client"

import { useEffect, useState } from "react"

import { useAuth } from "@/lib/contexts/auth-context"
import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import type { PermissionType } from "@/lib/auth/permissions"
import { resolvePermissionValue } from "@/lib/auth/permissions"

type PermissionState = {
  loading: boolean
  allowed: boolean
  error: string | null
}

const initialState: PermissionState = {
  loading: true,
  allowed: false,
  error: null,
}

/**
 * Generic hook to check a single permission
 */
export function usePermission(permission: PermissionType) {
  const { session, initializing } = useAuth()
  const [state, setState] = useState<PermissionState>(initialState)

  useEffect(() => {
    if (initializing) {
      setState({ loading: true, allowed: false, error: null })
      return
    }

    if (!session) {
      setState({ loading: false, allowed: false, error: "no-session" })
      return
    }

    const supabase = getBrowserSupabaseClient()
    let isMounted = true

    ;(async () => {
      setState({ loading: true, allowed: false, error: null })

      // First, find the person by email
      if (!session.user.email) {
        setState({ loading: false, allowed: false, error: "User email not found" })
        return
      }

      const { data: personData, error: personError } = await supabase
        .from("people")
        .select("id")
        .eq("email", session.user.email)
        .single()

      if (!isMounted) return

      if (personError || !personData) {
        setState({ loading: false, allowed: false, error: personError?.message ?? "Person not found" })
        return
      }

      // Then, check permissions using person_id
      const { data, error } = await supabase
        .from("person_permissions")
        .select("*")
        .eq("person_id", personData.id)
        .maybeSingle()

      if (!isMounted) return

      if (error) {
        setState({ loading: false, allowed: false, error: error.message })
        return
      }

      setState({
        loading: false,
        allowed: resolvePermissionValue(data, permission),
        error: null,
      })
    })()

    return () => {
      isMounted = false
    }
  }, [session, permission, initializing])

  return state
}

/**
 * Hook to check multiple permissions at once
 */
export function usePermissions(permissions: PermissionType[]) {
  const { session, initializing } = useAuth()
  const [state, setState] = useState<{
    loading: boolean
    permissions: Record<PermissionType, boolean>
    error: string | null
  }>({
    loading: true,
    permissions: {} as Record<PermissionType, boolean>,
    error: null,
  })

  useEffect(() => {
    if (initializing) {
      setState({ loading: true, permissions: {} as Record<PermissionType, boolean>, error: null })
      return
    }

    if (!session) {
      setState({ loading: false, permissions: {} as Record<PermissionType, boolean>, error: "no-session" })
      return
    }

    const supabase = getBrowserSupabaseClient()
    let isMounted = true

    ;(async () => {
      setState((prev) => ({ ...prev, loading: true, error: null }))

      if (!session.user.email) {
        setState({
          loading: false,
          permissions: {} as Record<PermissionType, boolean>,
          error: "User email not found",
        })
        return
      }

      const { data: personData, error: personError } = await supabase
        .from("people")
        .select("id")
        .eq("email", session.user.email)
        .single()

      if (!isMounted) return

      if (personError || !personData) {
        setState({
          loading: false,
          permissions: {} as Record<PermissionType, boolean>,
          error: personError?.message ?? "Person not found",
        })
        return
      }

      // Fetch all requested permissions at once
      const { data, error } = await supabase
        .from("person_permissions")
        .select("*")
        .eq("person_id", personData.id)
        .maybeSingle()

      if (!isMounted) return

      if (error) {
        setState({
          loading: false,
          permissions: {} as Record<PermissionType, boolean>,
          error: error.message,
        })
        return
      }

      const permissionResults: Record<PermissionType, boolean> = {} as Record<PermissionType, boolean>
      permissions.forEach((permission) => {
        permissionResults[permission] = resolvePermissionValue(data, permission)
      })

      setState({
        loading: false,
        permissions: permissionResults,
        error: null,
      })
    })()

    return () => {
      isMounted = false
    }
  }, [session, permissions.join(","), initializing])

  return state
}

/**
 * Legacy hook for backward compatibility
 * @deprecated Use usePermission("accessPeopleManagement") instead
 */
export function usePeopleManagementPermission() {
  return usePermission("accessPeopleManagement")
}
