import { getServiceSupabaseClient } from "@/lib/supabase/server"
import { getWorkdaysInRange, calculateExpectedHours } from "./workdays"
import { getTotalAssignedHours } from "./calculations"
import type { WorkItem, Settings } from "@/lib/types"

/**
 * Auto-create time entries for a work item
 * Creates entries for all dates between start_date and end_date (including future dates)
 * @param workItem - Work item to create time entries for
 * @param settings - Settings object with workDaysByMonth
 */
export async function autoCreateTimeEntries(workItem: WorkItem, settings: Settings): Promise<void> {
  const service = await getServiceSupabaseClient()

  if (!workItem.start || !workItem.end || !workItem.projectId) {
    return
  }

  const startDate = typeof workItem.start === "string" 
    ? workItem.start 
    : workItem.start.toISOString().split("T")[0]
  const endDate = typeof workItem.end === "string" 
    ? workItem.end 
    : workItem.end.toISOString().split("T")[0]

  // Get all dates in range (including non-workdays)
  const allDates: string[] = []
  const start = new Date(startDate)
  const end = new Date(endDate)

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    allDates.push(`${year}-${month}-${day}`)
  }

  // Calculate total assigned hours
  const totalAssignedHours = getTotalAssignedHours(workItem, settings)

  // Check existing time entries for this work item
  const { data: existingEntries } = await service
    .from("time_entries")
    .select("date")
    .eq("work_item_id", workItem.id)

  const existingDates = new Set((existingEntries ?? []).map((e) => e.date))

  // Create time entries for dates that don't exist yet
  const entriesToCreate = allDates
    .filter((date) => !existingDates.has(date))
    .map((date) => {
      const expectedHours = calculateExpectedHours(
        date,
        totalAssignedHours,
        workItem.start!,
        workItem.end!,
        settings,
      )

      return {
        id: crypto.randomUUID(),
        work_item_id: workItem.id,
        project_id: workItem.projectId,
        assignee_id: workItem.assigneeId,
        date,
        expected_hours: expectedHours, // Store calculated expected_hours
        actual_hours: expectedHours, // Initial default: actual_hours = expected_hours
        is_modified: false, // Initially not modified
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    })

  if (entriesToCreate.length > 0) {
    const { error } = await service.from("time_entries").insert(entriesToCreate)

    if (error) {
      console.error("[autoCreateTimeEntries] Error creating time entries:", error)
      throw new Error(`Failed to create time entries: ${error.message}`)
    }
  }
}

/**
 * Update time entries when a work item is updated
 * Recalculates expected_hours for existing entries and creates new ones if date range expanded
 * @param workItem - Updated work item
 * @param oldWorkItem - Previous work item state (optional)
 * @param settings - Settings object
 */
export async function updateTimeEntriesForWorkItem(
  workItem: WorkItem,
  oldWorkItem?: WorkItem,
  settings?: Settings,
): Promise<void> {
  const service = await getServiceSupabaseClient()
  
  if (!settings) {
    const { data: settingsData } = await service.from("settings").select("*").limit(1).maybeSingle()
    if (!settingsData) {
      throw new Error("Settings not found")
    }
    settings = {
      projectTypes: settingsData.project_types ?? [],
      devModes: settingsData.dev_modes ?? [],
      tags: settingsData.tags ?? [],
      workHoursPerDay: settingsData.work_hours_per_day ?? 8,
      workDaysByMonth: (settingsData.work_days_by_month as Record<string, string[]>) ?? {},
      resourceFilters: undefined,
    }
  }

  // Calculate total assigned hours
  const totalAssignedHours = getTotalAssignedHours(workItem, settings)

  // If date range or workload changed, update existing entries' expected_hours
  if (oldWorkItem) {
    const oldStart = typeof oldWorkItem.start === "string" 
      ? oldWorkItem.start 
      : oldWorkItem.start.toISOString().split("T")[0]
    const oldEnd = typeof oldWorkItem.end === "string" 
      ? oldWorkItem.end 
      : oldWorkItem.end.toISOString().split("T")[0]
    const newStart = typeof workItem.start === "string" 
      ? workItem.start 
      : workItem.start.toISOString().split("T")[0]
    const newEnd = typeof workItem.end === "string" 
      ? workItem.end 
      : workItem.end.toISOString().split("T")[0]

    if (oldStart !== newStart || oldEnd !== newEnd || oldWorkItem.workloadPct !== workItem.workloadPct) {
      // Date range or workload changed - update existing entries and recreate if needed
      const { data: existingEntries } = await service
        .from("time_entries")
        .select("id, date")
        .eq("work_item_id", workItem.id)

      // Update expected_hours for existing entries
      if (existingEntries && existingEntries.length > 0) {
        for (const entry of existingEntries) {
          const expectedHours = calculateExpectedHours(
            entry.date,
            totalAssignedHours,
            workItem.start!,
            workItem.end!,
            settings,
          )
          await service
            .from("time_entries")
            .update({ expected_hours: expectedHours })
            .eq("id", entry.id)
        }
      }

      // Recreate entries for new date range
      await autoCreateTimeEntries(workItem, settings)
    }
  } else {
    // New work item - create entries
    await autoCreateTimeEntries(workItem, settings)
  }
}

