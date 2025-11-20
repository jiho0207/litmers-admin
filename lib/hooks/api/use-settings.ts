"use client"

import { useEffect } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import type { Settings } from "@/lib/types"

type ApiSettings = Settings

const fetchSettings = async (): Promise<ApiSettings> => {
  const res = await fetch("/api/settings")
  if (!res.ok) {
    await parseError(res, "Failed to fetch settings")
  }
  const data = (await res.json()) as ApiSettings
  return data
}

async function parseError(res: Response, fallback: string) {
  try {
    const body = await res.json()
    if (body && typeof body.error === "string") {
      throw new Error(`${body.error}${body.message ? `: ${body.message}` : ""}`)
    }
    if (body && typeof body.message === "string") {
      throw new Error(body.message)
    }
  } catch (e) {
    if (e instanceof Error) {
      throw e
    }
    // ignore json parsing errors
  }
  throw new Error(fallback)
}

export function useSettings() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ["settings"],
    queryFn: fetchSettings,
    staleTime: 1000 * 60 * 5, // 5 minutes
  })

  // Real-time subscription
  useEffect(() => {
    if (!query.data) return

    const supabase = getBrowserSupabaseClient()
    const channel = supabase
      .channel("settings-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "settings",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["settings"] })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [query.data, queryClient])

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<Settings>) => {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      })
      if (!res.ok) {
        await parseError(res, "Failed to update settings")
      }
      const data = (await res.json()) as ApiSettings
      return data
    },
    onMutate: async (updates) => {
      await queryClient.cancelQueries({ queryKey: ["settings"] })
      const previous = queryClient.getQueryData<ApiSettings>(["settings"])
      queryClient.setQueryData<ApiSettings>(["settings"], (old) => {
        if (!old) return old
        return { ...old, ...updates }
      })
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["settings"], context.previous)
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["settings"] })
    },
  })

  return {
    ...query,
    settings: query.data,
    updateSettings: updateMutation.mutateAsync,
    updateStatus: updateMutation.status,
    isUpdating: updateMutation.isPending,
  }
}

// Backwards compatibility
export function useSettingsQuery() {
  return useSettings()
}

