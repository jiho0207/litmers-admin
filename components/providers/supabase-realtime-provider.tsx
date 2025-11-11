"use client"

import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import { entityKeys } from "@/lib/react-query/hooks"

const TABLES = [
  { name: "companies", key: entityKeys.companies.all },
  { name: "people", key: entityKeys.people.all },
  { name: "projects", key: entityKeys.projects.all },
  { name: "contracts", key: entityKeys.contracts.all },
]

export function SupabaseRealtimeProvider() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const client = getBrowserSupabaseClient()
    const channels = TABLES.map(({ name, key }) =>
      client
        .channel(`realtime:${name}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: name },
          () => {
            void queryClient.invalidateQueries({ queryKey: key })
          },
        )
        .subscribe(),
    )

    return () => {
      channels.forEach((channel) => {
        void client.removeChannel(channel)
      })
    }
  }, [queryClient])

  return null
}
