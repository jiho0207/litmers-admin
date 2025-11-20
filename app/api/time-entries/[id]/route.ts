import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getServiceSupabaseClient } from "@/lib/supabase/server"
import { isWorkday } from "@/lib/time-entry/workdays"
import type { Settings } from "@/lib/types"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const updateTimeEntrySchema = z.object({
  actualHours: z.number().min(0, "actual_hours must be >= 0").optional(),
  expectedHours: z.number().min(0, "expected_hours must be >= 0").optional(),
  notes: z.string().optional(),
})

/**
 * @swagger
 * /api/time-entries/{id}:
 *   patch:
 *     summary: Update a time entry
 *     description: Update actual_hours for a time entry. Future dates cannot be edited.
 *     tags:
 *       - Time Entries
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Time entry ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               actualHours:
 *                 type: number
 *                 minimum: 0
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Time entry updated successfully
 *       400:
 *         description: Invalid request (future date, invalid actual_hours, etc.)
 *       404:
 *         description: Time entry not found
 *       500:
 *         description: Internal server error
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const body = await request.json()
    const validated = updateTimeEntrySchema.parse(body)

    const service = await getServiceSupabaseClient()

    // Fetch existing time entry
    const { data: existingEntry, error: fetchError } = await service
      .from("time_entries")
      .select("*")
      .eq("id", id)
      .single()

    if (fetchError || !existingEntry) {
      return NextResponse.json({ error: "Time entry not found" }, { status: 404 })
    }

    // Check if date is in the future
    const today = new Date().toISOString().split("T")[0] // YYYY-MM-DD
    if (existingEntry.date > today) {
      return NextResponse.json(
        { error: "Cannot edit time entries for future dates" },
        { status: 400 },
      )
    }

    // Fetch settings to check if it's a workday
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

    const settings: Settings = {
      projectTypes: settingsData.project_types ?? [],
      devModes: settingsData.dev_modes ?? [],
      tags: settingsData.tags ?? [],
      workHoursPerDay: settingsData.work_hours_per_day ?? 8,
      workDaysByMonth: (settingsData.work_days_by_month as Record<string, string[]>) ?? {},
      resourceFilters: undefined,
    }

    const isWorkdayDate = isWorkday(existingEntry.date, settings)
    // Use updated actual_hours if provided, otherwise use existing
    const actualHoursForOvertime = validated.actualHours !== undefined ? validated.actualHours : Number(existingEntry.actual_hours)
    const isOvertime = !isWorkdayDate && actualHoursForOvertime > 0

    // Update time entry
    const updatePayload: {
      actual_hours?: number
      expected_hours?: number
      notes?: string | null
      updated_at: string
    } = {
      updated_at: new Date().toISOString(),
    }
    
    if (validated.actualHours !== undefined) {
      updatePayload.actual_hours = validated.actualHours
    }
    if (validated.expectedHours !== undefined) {
      updatePayload.expected_hours = validated.expectedHours
    }
    if (validated.notes !== undefined) {
      updatePayload.notes = validated.notes ?? existingEntry.notes
    }

    const { data: updatedEntry, error: updateError } = await service
      .from("time_entries")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single()

    if (updateError) {
      throw new Error(`Failed to update time entry: ${updateError.message}`)
    }

    // Return updated entry with computed fields
    return NextResponse.json({
      id: updatedEntry.id,
      workItemId: updatedEntry.work_item_id ?? undefined,
      projectId: updatedEntry.project_id,
      assigneeId: updatedEntry.assignee_id,
      date: updatedEntry.date,
      expectedHours: updatedEntry.expected_hours ? Number(updatedEntry.expected_hours) : 0,
      actualHours: Number(updatedEntry.actual_hours),
      isModified: updatedEntry.is_modified ?? false,
      notes: updatedEntry.notes ?? undefined,
      status: updatedEntry.status ?? undefined,
      createdAt: new Date(updatedEntry.created_at),
      updatedAt: new Date(updatedEntry.updated_at),
      isOvertime,
    })
  } catch (error) {
    console.error("[Time Entries API PATCH] Error:", error)

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid request body", details: error.errors }, { status: 400 })
    }

    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ error: "Failed to update time entry", message: errorMessage }, { status: 500 })
  }
}

