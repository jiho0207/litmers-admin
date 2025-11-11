"use client"

import { useEffect, useRef } from "react"

import { useAuth } from "@/lib/contexts/auth-context"
import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/types.gen"
import { useToast } from "@/hooks/use-toast"

type ApprovalRow = Database["public"]["Tables"]["approvals"]["Row"]

export function ApprovalNotificationListener() {
  const { session } = useAuth()
  const { toast } = useToast()
  const notifiedAtRef = useRef<string | null>(null)

  useEffect(() => {
    if (!session) return

    const supabase = getBrowserSupabaseClient()
    const channel = supabase
      .channel(`approval-notify-${session.user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "approvals",
          filter: `user_id=eq.${session.user.id}`,
        },
        (payload) => {
          const updated = payload.new as ApprovalRow
          if (updated.status === "approved") {
            if (notifiedAtRef.current === updated.reviewed_at) {
              return
            }
            notifiedAtRef.current = updated.reviewed_at
            toast({
              title: "가입이 승인되었습니다",
              description: "이제 관리자에게 부여된 권한으로 시스템을 이용할 수 있습니다.",
            })
          }
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [session, toast])

  return null
}
