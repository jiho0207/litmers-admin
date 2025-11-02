"use client"

import { useEffect, useState } from "react"
import { dataStore } from "../store"

export function useStore() {
  const [, setTick] = useState(0)

  useEffect(() => {
    const unsubscribe = dataStore.subscribe(() => {
      setTick((t) => t + 1)
    })
    return unsubscribe
  }, [])

  return {
    companies: dataStore.companies,
    people: dataStore.people,
    contracts: dataStore.contracts,
    projects: dataStore.projects,
    auditLogs: dataStore.auditLogs,
    settings: dataStore.settings,
    timeEntries: dataStore.timeEntries,
    store: dataStore,
  }
}
