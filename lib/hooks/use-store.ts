"use client"

import { useEffect, useState } from "react"
import { getSupabaseStore } from "../store/supabase-store"

export function useStore() {
  const [, setTick] = useState(0)
  const store = getSupabaseStore()

  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      setTick((t) => t + 1)
    })
    return unsubscribe
  }, [store])

  return {
    companies: store.companies,
    people: store.people,
    contracts: store.contracts,
    projects: store.projects,
    auditLogs: store.auditLogs,
    settings: store.settings,
    timeEntries: store.timeEntries,
    store,
  }
}
