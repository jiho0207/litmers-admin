import { NextResponse, type NextRequest } from "next/server"
import { getServiceSupabaseClient } from "@/lib/supabase/server"
import { isWorkday, calculateExpectedHours, getTotalWorkdays } from "@/lib/time-entry/workdays"
import { getTotalAssignedHours } from "@/lib/time-entry/calculations"
import type { TimeEntry, WorkItem, Settings } from "@/lib/types"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

/**
 * @swagger
 * /api/time-entries:
 *   get:
 *     summary: Get time entries for a work item
 *     description: Retrieve all time entries for a specific work item, with computed expected_hours
 *     tags:
 *       - Time Entries
 *     parameters:
 *       - in: query
 *         name: work_item_id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Work item ID
 *     responses:
 *       200:
 *         description: List of time entries with computed expected_hours
 *       400:
 *         description: Missing work_item_id parameter
 *       500:
 *         description: Internal server error
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const workItemId = searchParams.get("work_item_id")

    if (!workItemId) {
      return NextResponse.json({ error: "work_item_id parameter is required" }, { status: 400 })
    }

    const service = await getServiceSupabaseClient()

    // Fetch time entries
    const { data: timeEntriesData, error: entriesError } = await service
      .from("time_entries")
      .select("*")
      .eq("work_item_id", workItemId)
      .order("date", { ascending: true })

    if (entriesError) {
      throw new Error(`Failed to fetch time entries: ${entriesError.message}`)
    }

    // Fetch work item to calculate expected hours
    const { data: workItemData, error: workItemError } = await service
      .from("work_items")
      .select("*")
      .eq("id", workItemId)
      .single()

    if (workItemError) {
      throw new Error(`Failed to fetch work item: ${workItemError.message}`)
    }

    // Fetch settings for workday calculation
    const { data: settingsData, error: settingsError } = await service
      .from("settings")
      .select("*")
      .limit(1)
      .maybeSingle()

    if (settingsError) {
      throw new Error(`Failed to fetch settings: ${settingsError.message}`)
    }

    if (!settingsData) {
      throw new Error("Settings not found")
    }

    // Map settings to Settings type
    const settings: Settings = {
      projectTypes: settingsData.project_types ?? [],
      devModes: settingsData.dev_modes ?? [],
      tags: settingsData.tags ?? [],
      workHoursPerDay: settingsData.work_hours_per_day ?? 8,
      workDaysByMonth: (settingsData.work_days_by_month as Record<string, string[]>) ?? {},
      resourceFilters: undefined,
    }

    // Map work item
    const workItem: WorkItem = {
      id: workItemData.id,
      projectId: workItemData.project_id,
      assigneeId: workItemData.assignee_id,
      role: workItemData.role,
      title: workItemData.title,
      memo: workItemData.memo ?? undefined,
      start: new Date(workItemData.start_date ?? workItemData.created_at),
      end: new Date(workItemData.end_date ?? workItemData.created_at),
      workloadPct: Number(workItemData.workload_pct),
      estimatedWorkAmount: workItemData.estimated_work_amount ? Number(workItemData.estimated_work_amount) : undefined,
      estimatedWorkHours: workItemData.estimated_work_hours ? Number(workItemData.estimated_work_hours) : undefined,
      estimatedCost: workItemData.estimated_cost ? Number(workItemData.estimated_cost) : undefined,
      status: workItemData.status ?? undefined,
    }

    // Map time entries - use expected_hours from DB if available, otherwise calculate
    const timeEntries: TimeEntry[] = (timeEntriesData ?? []).map((entry) => {
      const dateStr = entry.date
      
      // Use expected_hours from DB if available, otherwise calculate dynamically
      let expectedHours = entry.expected_hours ? Number(entry.expected_hours) : 0
      if (expectedHours === 0 && workItem) {
        // Fallback: calculate if DB value is 0 or missing
        const totalAssignedHours = getTotalAssignedHours(workItem, settings)
        expectedHours = calculateExpectedHours(
          dateStr,
          totalAssignedHours,
          workItem.start,
          workItem.end,
          settings,
        )
      }

      const isWorkdayDate = isWorkday(dateStr, settings)
      const isOvertime = !isWorkdayDate && entry.actual_hours > 0

      return {
        id: entry.id,
        workItemId: entry.work_item_id ?? undefined,
        projectId: entry.project_id,
        assigneeId: entry.assignee_id,
        date: dateStr,
        expectedHours,
        actualHours: Number(entry.actual_hours),
        isModified: entry.is_modified ?? false,
        notes: entry.notes ?? undefined,
        status: entry.status ?? undefined,
        createdAt: new Date(entry.created_at),
        updatedAt: new Date(entry.updated_at),
        isOvertime,
      }
    })

    return NextResponse.json(timeEntries)
  } catch (error) {
    console.error("[Time Entries API GET] Error:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ error: "Failed to fetch time entries", message: errorMessage }, { status: 500 })
  }
}

