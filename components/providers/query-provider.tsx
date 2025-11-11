"use client"

import type { ReactNode } from "react"
import { QueryClientProvider } from "@tanstack/react-query"

import { getQueryClient } from "@/lib/react-query/query-client"
import { SupabaseRealtimeProvider } from "@/components/providers/supabase-realtime-provider"

export function QueryProvider({ children }: { children: ReactNode }) {
  const client = getQueryClient()

  return (
    <QueryClientProvider client={client}>
      <SupabaseRealtimeProvider />
      {children}
    </QueryClientProvider>
  )
}
