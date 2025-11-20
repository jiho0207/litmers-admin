import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import { handleAuthorizationError, requireAdminDashboardAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

function countBy<T extends string | number>(items: T[]) {
  const map = new Map<T, number>()
  items.forEach((item) => {
    map.set(item, (map.get(item) ?? 0) + 1)
  })
  return Array.from(map.entries())
    .map(([key, value]) => ({ key, value }))
    .sort((a, b) => b.value - a.value)
}

function toDateKey(date: string) {
  return date.split("T")[0]
}

export async function GET(request: NextRequest) {
  try {
    await requireAdminDashboardAccess()
    const { searchParams } = new URL(request.url)
    const range = Number(searchParams.get("range") ?? 30)
    const rangeDays = Number.isNaN(range) ? 30 : Math.max(7, Math.min(range, 90))
    const from = new Date()
    from.setDate(from.getDate() - rangeDays)

    const service = await getServiceSupabaseClient()
    const { data, error } = await service
      .from("audit_logs")
      .select("*")
      .gte("performed_at", from.toISOString())
      .order("performed_at", { ascending: false })
      .limit(2000)

    if (error) {
      const fallbackResponse = {
        rangeDays,
        total: 0,
        actionCounts: [],
        entityCounts: [],
        actorCounts: [],
        timeline: [],
        peakHours: [],
        fieldChanges: [],
        warning: "audit_logs table unavailable or schema mismatch",
      }

      // Relation missing, column errors, or RLS blocking should not crash the UI.
      if (
        error.code === "42P01" ||
        error.code === "42703" ||
        error.code === "42501" ||
        /audit_logs/i.test(error.message ?? "")
      ) {
        console.warn("[Audit Reports API] Returning fallback analytics due to:", error.message)
        return NextResponse.json(fallbackResponse, { status: 200 })
      }

      throw new Error(error.message)
    }

    const logs = data ?? []
    const actionCounts = countBy(logs.map((log) => log.action))
    const entityCounts = countBy(logs.map((log) => log.entity_type))
    const actorCounts = countBy(logs.map((log) => log.actor_name ?? "Unknown"))

    const timelineMap = new Map<string, number>()
    const hourMap = new Map<number, number>()
    const fieldMap = new Map<string, number>()

    logs.forEach((log) => {
      const dateKey = toDateKey(log.performed_at)
      timelineMap.set(dateKey, (timelineMap.get(dateKey) ?? 0) + 1)

      const hour = new Date(log.performed_at).getHours()
      hourMap.set(hour, (hourMap.get(hour) ?? 0) + 1)

      const diff = log.diff as Record<string, { old?: unknown; new?: unknown }> | null
      if (diff) {
        Object.keys(diff).forEach((field) => {
          fieldMap.set(field, (fieldMap.get(field) ?? 0) + 1)
        })
      }
    })

    const timeline = Array.from(timelineMap.entries())
      .map(([date, value]) => ({ date, value }))
      .sort((a, b) => a.date.localeCompare(b.date))
    const peakHours = Array.from(hourMap.entries())
      .map(([hour, value]) => ({ hour, value }))
      .sort((a, b) => a.hour - b.hour)
    const fieldChanges = Array.from(fieldMap.entries())
      .map(([field, value]) => ({ field, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)

    return NextResponse.json({
      rangeDays,
      total: logs.length,
      actionCounts,
      entityCounts: entityCounts.slice(0, 8),
      actorCounts: actorCounts.slice(0, 8),
      timeline,
      peakHours,
      fieldChanges,
    })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("[Audit Reports API] Failed to load analytics", error)
    return NextResponse.json({ error: "Failed to load audit analytics" }, { status: 500 })
  }
}
