import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireProjectManagementAccess } from "@/lib/auth/permissions"
import { updateWorkItem, deleteWorkItem } from "@/lib/supabase/repositories"
import { workItemInputSchema } from "@/lib/validators/project"

const updateWorkItemSchema = workItemInputSchema.partial()

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireProjectManagementAccess()
    
    const { id: workItemId } = await params
    const body = await request.json()
    const validated = updateWorkItemSchema.parse(body)

    // Fetch old work item for comparison
    const { fetchWorkItemById } = await import("@/lib/supabase/repositories")
    const oldWorkItem = await fetchWorkItemById(workItemId).catch(() => undefined)

    // Update work item using repository function (handles workload validation)
    const updated = await updateWorkItem(workItemId, {
      assigneeId: validated.assigneeId,
      role: validated.role as "PM" | "Designer" | "Dev" | "No-code" | "QA" | undefined,
      title: validated.title,
      memo: validated.memo,
      start: validated.start,
      end: validated.end,
      workloadPct: validated.workloadPct,
      status: validated.status,
      estimatedWorkAmount: validated.estimatedWorkAmount,
      estimatedWorkHours: validated.estimatedWorkHours,
      estimatedCost: validated.estimatedCost,
    })

    // Update time entries if work item changed
    try {
      const { updateTimeEntriesForWorkItem } = await import("@/lib/time-entry/auto-create")
      const { getServiceSupabaseClient } = await import("@/lib/supabase/server")
      const service = await getServiceSupabaseClient()
      const { data: settingsData } = await service.from("settings").select("*").limit(1).maybeSingle()
      
      if (settingsData) {
        const settings = {
          projectTypes: settingsData.project_types ?? [],
          devModes: settingsData.dev_modes ?? [],
          tags: settingsData.tags ?? [],
          workHoursPerDay: settingsData.work_hours_per_day ?? 8,
          workDaysByMonth: (settingsData.work_days_by_month as Record<string, string[]>) ?? {},
          resourceFilters: undefined,
        }
        await updateTimeEntriesForWorkItem(updated, oldWorkItem, settings)
      }
    } catch (timeEntryError) {
      console.error("[work-items PUT] Error updating time entries:", timeEntryError)
      // Don't fail the work item update if time entry update fails
    }

    // Map to API response format
    const response = {
      id: updated.id,
      project_id: updated.projectId,
      assignee_id: updated.assigneeId,
      role: updated.role,
      title: updated.title,
      memo: updated.memo ?? null,
      start_date: updated.start.toISOString().split("T")[0],
      end_date: updated.end.toISOString().split("T")[0],
      workload_pct: updated.workloadPct,
      status: updated.status ?? "예정됨",
      estimated_work_amount: updated.estimatedWorkAmount ?? null,
      estimated_work_hours: updated.estimatedWorkHours ?? null,
      estimated_cost: updated.estimatedCost ?? null,
    }

    return NextResponse.json(response)
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "입력값을 확인해주세요." }, { status: 400 })
    }

    // Handle workload validation errors
    if (error instanceof Error && error.message.includes("Workload")) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Handle not found errors
    if (error instanceof Error && error.message.includes("not found")) {
      return NextResponse.json({ error: "작업 항목을 찾을 수 없습니다." }, { status: 404 })
    }

    console.error("[work-items PUT] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireProjectManagementAccess()
    
    const { id: workItemId } = await params

    // Delete work item using repository function
    await deleteWorkItem(workItemId)

    return NextResponse.json({ success: true })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    // Handle not found errors
    if (error instanceof Error && error.message.includes("not found")) {
      return NextResponse.json({ error: "작업 항목을 찾을 수 없습니다." }, { status: 404 })
    }

    console.error("[work-items DELETE] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

