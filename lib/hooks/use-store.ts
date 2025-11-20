"use client"

import { useEffect, useState } from "react"
import { getSupabaseStore } from "../store/supabase-store"
import { DEFAULT_RESOURCE_FILTERS } from "@/lib/types"

export function useStore() {
  const [, setTick] = useState(0)
  const store = getSupabaseStore()

  useEffect(() => {
    if (!store) return
    const unsubscribe = store.subscribe(() => {
      setTick((t) => t + 1)
    })
    return unsubscribe
  }, [store])

  if (!store) {
    return {
      companies: [],
      people: [],
      contracts: [],
      projects: [],
      auditLogs: [],
      settings: {
        projectTypes: [],
        devModes: [],
        tags: [],
        workHoursPerDay: 8,
        workDaysByMonth: {},
        resourceFilters: { ...DEFAULT_RESOURCE_FILTERS },
      },
      timeEntries: [],
      store: null,
    }
  }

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
