"use client"

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { AuditAction, AuditLog } from "@/lib/types"

export interface AuditLogFilters {
  entityId?: string
  entityTypes?: string[]
  actions?: AuditAction[]
  actorId?: string
  actorName?: string
  search?: string
  from?: Date | string
  to?: Date | string
  limit?: number
}

export interface AuditRetentionSettings {
  retentionDays: number
  archiveEnabled: boolean
  lastRunAt?: string | null
  updatedAt?: string | null
}

type AuditLogApiResponse = {
  items: any[]
  nextCursor: string | null
}

function toISOString(value?: Date | string) {
  if (!value) return undefined
  if (typeof value === "string") return value
  return value.toISOString()
}

function buildQueryParams(filters: AuditLogFilters, cursor?: string | null) {
  const params = new URLSearchParams()
  if (filters.entityId) params.set("entityId", filters.entityId)
  filters.entityTypes?.forEach((type) => params.append("entityType", type))
  filters.actions?.forEach((action) => params.append("action", action))
  if (filters.actorId) params.set("actorId", filters.actorId)
  if (filters.actorName) params.set("actorName", filters.actorName)
  if (filters.search) params.set("search", filters.search)
  const from = toISOString(filters.from)
  const to = toISOString(filters.to)
  if (from) params.set("from", from)
  if (to) params.set("to", to)
  if (filters.limit) params.set("limit", String(filters.limit))
  if (cursor) params.set("cursor", cursor)
  return params.toString()
}

function deserializeLog(payload: any): AuditLog {
  const performedAt = payload.performedAt ? new Date(payload.performedAt) : new Date(payload.at ?? Date.now())
  const at = payload.at ? new Date(payload.at) : performedAt
  return {
    id: payload.id,
    entityType: payload.entityType ?? payload.entity_type,
    entityId: payload.entityId ?? payload.entity_id ?? null,
    action: payload.action,
    actor: payload.actor ?? payload.actorName ?? "system",
    actorId: payload.actorId ?? null,
    at,
    performedAt,
    diff: Array.isArray(payload.diff) ? payload.diff : [],
    message: payload.message ?? payload.summary ?? "",
    oldValues: payload.oldValues ?? null,
    newValues: payload.newValues ?? null,
    ipAddress: payload.ipAddress ?? null,
    userAgent: payload.userAgent ?? null,
    sessionId: payload.sessionId ?? null,
  }
}

async function fetchAuditLogs(filters: AuditLogFilters, cursor?: string | null) {
  const query = buildQueryParams(filters, cursor)
  const res = await fetch(`/api/audit/logs?${query}`, { cache: "no-store" })
  if (!res.ok) {
    throw new Error("Failed to fetch audit logs")
  }
  const data = (await res.json()) as AuditLogApiResponse
  return {
    items: data.items.map(deserializeLog),
    nextCursor: data.nextCursor,
  }
}

export function useAuditLogsInfinite(filters: AuditLogFilters) {
  return useInfiniteQuery({
    queryKey: ["audit-logs", filters],
    queryFn: ({ pageParam }) => fetchAuditLogs(filters, pageParam as string | undefined),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    initialPageParam: undefined,
  })
}

export function useAuditLogsQuery(filters: AuditLogFilters) {
  return useQuery({
    queryKey: ["audit-logs-list", filters],
    queryFn: () => fetchAuditLogs(filters).then((res) => res.items),
    staleTime: 5 * 60 * 1000,
  })
}

async function fetchRetentionSettings() {
  const res = await fetch("/api/audit/retention")
  if (!res.ok) {
    throw new Error("Failed to load retention policy")
  }
  return (await res.json()) as AuditRetentionSettings
}

export function useAuditRetention() {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ["audit-retention"],
    queryFn: fetchRetentionSettings,
    staleTime: 5 * 60 * 1000,
  })

  const updateMutation = useMutation({
    mutationFn: async (payload: { retentionDays: number; archiveEnabled?: boolean }) => {
      const res = await fetch("/api/audit/retention", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        throw new Error("Failed to update retention policy")
      }
      return (await res.json()) as AuditRetentionSettings
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["audit-retention"], data)
    },
  })

  const applyMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/audit/retention", { method: "POST" })
      if (!res.ok) {
        throw new Error("Failed to apply retention policy")
      }
      return (await res.json()) as { deleted: number }
    },
  })

  return {
    settings: query.data,
    ...query,
    updateRetention: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    applyRetention: applyMutation.mutateAsync,
    isApplying: applyMutation.isPending,
  }
}

export interface AuditReportResponse {
  rangeDays: number
  total: number
  actionCounts: Array<{ key: string; value: number }>
  entityCounts: Array<{ key: string; value: number }>
  actorCounts: Array<{ key: string; value: number }>
  timeline: Array<{ date: string; value: number }>
  peakHours: Array<{ hour: number; value: number }>
  fieldChanges: Array<{ field: string; value: number }>
}

async function fetchAuditReports(rangeDays: number) {
  const res = await fetch(`/api/audit/reports?range=${rangeDays}`)
  if (!res.ok) {
    throw new Error("Failed to load audit analytics")
  }
  return (await res.json()) as AuditReportResponse
}

export function useAuditReports(rangeDays = 30) {
  return useQuery({
    queryKey: ["audit-reports", rangeDays],
    queryFn: () => fetchAuditReports(rangeDays),
    staleTime: 5 * 60 * 1000,
  })
}

export function exportAuditLogs(format: "csv" | "json" | "pdf", filters: AuditLogFilters) {
  const query = buildQueryParams(filters)
  const target = `/api/audit/export?format=${format}&${query}`
  if (typeof window !== "undefined") {
    window.open(target, "_blank")
  }
}

