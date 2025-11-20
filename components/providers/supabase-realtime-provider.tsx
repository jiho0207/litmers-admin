"use client"

import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import { entityKeys } from "@/lib/react-query/hooks"

type TableSubscription = {
  name: string
  keys: readonly unknown[][]
}

const TABLES: TableSubscription[] = [
  { name: "companies", keys: [entityKeys.companies.all] },
  { name: "people", keys: [entityKeys.people.all] },
  { name: "projects", keys: [entityKeys.projects.all, entityKeys.dashboard.kpis] },
  { name: "contracts", keys: [entityKeys.contracts.all, entityKeys.dashboard.kpis] },
  { name: "work_items", keys: [entityKeys.projects.all, entityKeys.dashboard.kpis] },
  { name: "milestones", keys: [entityKeys.dashboard.kpis, entityKeys.projects.all, entityKeys.contracts.all] },
]

const DEBOUNCE_MS = 200

export function SupabaseRealtimeProvider() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const client = getBrowserSupabaseClient()
    const debounceMap = new Map<string, ReturnType<typeof setTimeout>>()

    const scheduleInvalidation = (key: readonly unknown[]) => {
      const serialized = JSON.stringify(key)
      const existing = debounceMap.get(serialized)
      if (existing) {
        clearTimeout(existing)
      }

      const timeoutId = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: key })
        debounceMap.delete(serialized)
      }, DEBOUNCE_MS)
      debounceMap.set(serialized, timeoutId)
    }

    const channels = TABLES.map(({ name, keys }) =>
      client
        .channel(`realtime:${name}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: name },
          () => {
            keys.forEach((key) => scheduleInvalidation(key))
          },
        )
        .subscribe(),
    )

    return () => {
      debounceMap.forEach((timeoutId) => clearTimeout(timeoutId))
      channels.forEach((channel) => {
        void client.removeChannel(channel)
      })
    }
  }, [queryClient])

  return null
}
