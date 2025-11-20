import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireProjectManagementAccess } from "@/lib/auth/permissions"
import { fetchWorkItemsByProject, fetchWorkItemsByAssignee } from "@/lib/supabase/repositories"
import { workItemInputSchema } from "@/lib/validators/project"

const createWorkItemSchema = workItemInputSchema.extend({
  projectId: z.string().uuid("유효한 프로젝트 ID가 필요합니다."),
})

export async function GET(request: NextRequest) {
  try {
    await requireProjectManagementAccess()
    
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get("projectId")
    const assigneeId = searchParams.get("assigneeId")

    if (!projectId && !assigneeId) {
      return NextResponse.json({ error: "projectId 또는 assigneeId 파라미터가 필요합니다." }, { status: 400 })
    }

    let workItems
    if (projectId) {
      workItems = await fetchWorkItemsByProject(projectId)
    } else if (assigneeId) {
      workItems = await fetchWorkItemsByAssignee(assigneeId)
    } else {
      return NextResponse.json({ error: "projectId 또는 assigneeId 파라미터가 필요합니다." }, { status: 400 })
    }

    // Map to API response format
    const mapped = workItems.map((item) => ({
      id: item.id,
      project_id: item.projectId,
      assignee_id: item.assigneeId,
      role: item.role,
      title: item.title,
      memo: item.memo ?? null,
      start_date: item.start.toISOString().split("T")[0],
      end_date: item.end.toISOString().split("T")[0],
      workload_pct: item.workloadPct,
      status: item.status ?? "예정됨",
      estimated_work_amount: item.estimatedWorkAmount ?? null,
      estimated_work_hours: item.estimatedWorkHours ?? null,
      estimated_cost: item.estimatedCost ?? null,
    }))

    return NextResponse.json(mapped)
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    console.error("[work-items GET] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Allow users to create work items for themselves (for Extra Work)
    // Check if user is creating work item for themselves
    const body = await request.json()
    const { requireAuth } = await import("@/lib/auth/permissions")
    const { session } = await requireAuth()
    
    // Get person ID from email
    const { getServerSupabaseClient } = await import("@/lib/supabase/server")
    const supabase = await getServerSupabaseClient()
    const { data: personData } = await supabase
      .from("people")
      .select("id")
      .eq("email", session.user.email)
      .maybeSingle()
    
    const personId = personData?.id
    
    // If user is creating work item for themselves, allow it
    // Otherwise, require project management access
    if (body.assigneeId && personId && body.assigneeId !== personId) {
      await requireProjectManagementAccess()
    }
    
    console.log("[work-items POST] Request body:", JSON.stringify(body, null, 2))
    
    const validated = createWorkItemSchema.parse(body)
    console.log("[work-items POST] Validated data:", JSON.stringify(validated, null, 2))

    const { createWorkItem } = await import("@/lib/supabase/repositories")
    
    // Create work item using repository function (handles workload validation)
    const created = await createWorkItem(validated.projectId, {
      assigneeId: validated.assigneeId,
      role: validated.role as "PM" | "Designer" | "Dev" | "No-code" | "QA",
      title: validated.title,
      memo: validated.memo,
      start: validated.start,
      end: validated.end,
      workloadPct: validated.workloadPct,
      status: validated.status ?? "예정됨",
      estimatedWorkAmount: validated.estimatedWorkAmount,
      estimatedWorkHours: validated.estimatedWorkHours,
      estimatedCost: validated.estimatedCost,
    })

    // Auto-create time entries for the work item
    try {
      const { autoCreateTimeEntries } = await import("@/lib/time-entry/auto-create")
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
        await autoCreateTimeEntries(created, settings)
      }
    } catch (timeEntryError) {
      console.error("[work-items POST] Error creating time entries:", timeEntryError)
      // Don't fail the work item creation if time entry creation fails
    }

    // Map to API response format
    const response = {
      id: created.id,
      project_id: created.projectId,
      assignee_id: created.assigneeId,
      role: created.role,
      title: created.title,
      memo: created.memo ?? null,
      start_date: created.start.toISOString().split("T")[0],
      end_date: created.end.toISOString().split("T")[0],
      workload_pct: created.workloadPct,
      status: created.status ?? "예정됨",
      estimated_work_amount: created.estimatedWorkAmount ?? null,
      estimated_work_hours: created.estimatedWorkHours ?? null,
      estimated_cost: created.estimatedCost ?? null,
    }

    return NextResponse.json(response, { status: 201 })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    if (error instanceof z.ZodError) {
      console.error("[work-items POST] Validation error:", error.errors)
      return NextResponse.json({ error: error.errors[0]?.message ?? "입력값을 확인해주세요." }, { status: 400 })
    }

    // Handle workload validation errors
    if (error instanceof Error && error.message.includes("Workload")) {
      console.error("[work-items POST] Workload validation error:", error.message)
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    console.error("[work-items POST] Unexpected error:", error)
    if (error instanceof Error) {
      console.error("[work-items POST] Error message:", error.message)
      console.error("[work-items POST] Error stack:", error.stack)
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

