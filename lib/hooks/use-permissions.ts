"use client"

import { useEffect, useState } from "react"

import { useAuth } from "@/lib/contexts/auth-context"
import { getBrowserSupabaseClient } from "@/lib/supabase/client"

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

export function usePeopleManagementPermission() {
  const { session } = useAuth()
  const [state, setState] = useState<PermissionState>(initialState)

  useEffect(() => {
    if (!session) {
      setState({ loading: false, allowed: false, error: "no-session" })
      return
    }

    const supabase = getBrowserSupabaseClient()
    let isMounted = true

    ;(async () => {
      setState({ loading: true, allowed: false, error: null })
      
      // First, find the person by email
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
        .select("workforce_menu_access")
        .eq("person_id", personData.id)
        .single()

      if (!isMounted) return

      if (error) {
        setState({ loading: false, allowed: false, error: error.message })
        return
      }

      setState({
        loading: false,
        allowed: Boolean(data?.workforce_menu_access),
        error: null,
      })
    })()

    return () => {
      isMounted = false
    }
  }, [session])

  return state
}
