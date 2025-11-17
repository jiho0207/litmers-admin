import { useEffect } from "react"

import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import type { WorkItem } from "@/lib/types"

export interface AssignmentEvent {
  type: "INSERT" | "UPDATE" | "DELETE"
  workItem: WorkItem
}

export function useAssignmentNotifications(
  callback: (event: AssignmentEvent) => void,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return

    const client = getBrowserSupabaseClient()
    const channel = client
      .channel("work-item-notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "work_items" },
        (payload) => {
          const row = (payload.new ?? payload.old) as any
          if (!row) return
          const workItem: WorkItem = {
            id: row.id,
            projectId: row.project_id,
            assigneeId: row.assignee_id,
            role: row.role,
            title: row.title,
            memo: row.memo ?? undefined,
            start: row.start_date ? new Date(row.start_date) : new Date(),
            end: row.end_date ? new Date(row.end_date) : new Date(),
            workloadPct: row.workload_pct ?? 0,
            estimatedWorkAmount: row.estimated_work_amount ?? undefined,
            estimatedWorkHours: row.estimated_work_hours ?? undefined,
            estimatedCost: row.estimated_cost ?? undefined,
            status: row.status,
          }
          callback({ type: payload.eventType as AssignmentEvent["type"], workItem })
        },
      )
      .subscribe()

    return () => {
      client.removeChannel(channel)
    }
  }, [callback, enabled])
}
