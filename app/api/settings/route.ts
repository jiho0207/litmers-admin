import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireSettingsAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient, createScopedServerClient } from "@/lib/supabase/server"
import type { Database } from "@/lib/supabase/types.gen"
import { DEFAULT_RESOURCE_FILTERS, type ResourceFilterPreferences, type Settings } from "@/lib/types"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const resourceFilterSchema = z.object({
  datePreset: z.enum(["this_week", "next_week", "this_month", "next_month", "custom"]).optional(),
  customRange: z
    .object({
      from: z.string().nullable().optional(),
      to: z.string().nullable().optional(),
    })
    .optional(),
  roles: z.array(z.string()).optional(),
  contractTypes: z.array(z.string()).optional(),
  statuses: z
    .array(z.enum(["overloaded", "optimal", "available", "unassigned"]))
    .optional(),
  search: z.string().optional(),
})

const updateSettingsSchema = z.object({
  projectTypes: z.array(z.string()).optional(),
  devModes: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  workHoursPerDay: z.number().min(1).max(24).optional(),
  workDaysByMonth: z.record(z.array(z.string())).optional(), // {"YYYY-MM": ["YYYY-MM-DD", ...]}
  resourceFilters: resourceFilterSchema.optional(),
})

type SettingsRow = Database["public"]["Tables"]["settings"]["Row"]

const DEFAULT_SETTINGS: Settings = {
  projectTypes: [],
  devModes: [],
  tags: [],
  workHoursPerDay: 8,
  workDaysByMonth: {},
  resourceFilters: DEFAULT_RESOURCE_FILTERS,
}

let resourceFilterColumnAvailable = true

function isMissingResourceColumnError(error: { code?: string | null; message?: string | null }) {
  if (!error) return false
  if (error.code === "42703") return true
  const msg = error.message ?? ""
  return msg.includes("resource_filter_preferences")
}

function sanitizeResourceFilters(
  value?: Partial<ResourceFilterPreferences> | null,
): ResourceFilterPreferences {
  const preset = value?.datePreset && ["this_week", "next_week", "this_month", "next_month", "custom"].includes(value.datePreset)
    ? value.datePreset
    : DEFAULT_RESOURCE_FILTERS.datePreset

  return {
    datePreset: preset,
    customRange: value?.customRange
      ? {
          from: value.customRange.from ?? null,
          to: value.customRange.to ?? null,
        }
      : undefined,
    roles: Array.isArray(value?.roles) ? [...value.roles] : [],
    contractTypes: Array.isArray(value?.contractTypes) ? [...value.contractTypes] : [],
    statuses: Array.isArray(value?.statuses) ? [...value.statuses] : [],
    search: typeof value?.search === "string" ? value.search : "",
  }
}

function mapSettings(row: SettingsRow | null): Settings | null {
  if (!row) return null
  
  // Convert work_days_by_month JSONB to Record<string, string[]>
  let workDaysByMonth: Record<string, string[]> = {}
  if (row.work_days_by_month && typeof row.work_days_by_month === 'object') {
    workDaysByMonth = row.work_days_by_month as Record<string, string[]>
  }
  
  return {
    projectTypes: row.project_types ?? [],
    devModes: row.dev_modes ?? [],
    tags: row.tags ?? [],
    workHoursPerDay: row.work_hours_per_day ?? DEFAULT_SETTINGS.workHoursPerDay,
    workDaysByMonth,
    resourceFilters: sanitizeResourceFilters(
      (row.resource_filter_preferences as Partial<ResourceFilterPreferences> | null) ?? null,
    ),
  }
}

async function fetchSettingsDirect() {
  // Use service client to bypass RLS for reading settings
  // Settings are read-only for most users, and permission is checked at app level
  const service = await getServiceSupabaseClient()
  const { data, error } = await service.from("settings").select("*").limit(1).maybeSingle()
  if (error) {
    throw new Error(`Failed to fetch settings: ${error.message}`)
  }
  return mapSettings(data)
}

async function upsertSettingsDirect(updates: Partial<Settings>) {
  // Use service client for write operations to bypass RLS
  const service = await getServiceSupabaseClient()
  
  console.log("[upsertSettingsDirect] Checking for existing settings")
  const { data, error } = await service.from("settings").select("id").limit(1).maybeSingle()
  if (error) {
    console.error("[upsertSettingsDirect] Error fetching settings:", error)
    throw new Error(`Failed to fetch settings: ${error.message}`)
  }

  const payload: Partial<Database["public"]["Tables"]["settings"]["Update"]> = {}
  if (updates.projectTypes !== undefined) payload.project_types = updates.projectTypes
  if (updates.devModes !== undefined) payload.dev_modes = updates.devModes
  if (updates.tags !== undefined) payload.tags = updates.tags
  if (updates.workHoursPerDay !== undefined) payload.work_hours_per_day = updates.workHoursPerDay
  if (updates.workDaysByMonth !== undefined) {
    // Merge with existing work days by month
    const currentSettings = await fetchSettingsDirect()
    const merged = {
      ...(currentSettings?.workDaysByMonth ?? {}),
      ...updates.workDaysByMonth,
    }
    payload.work_days_by_month = merged as any
  }
  if (updates.resourceFilters !== undefined && resourceFilterColumnAvailable) {
    payload.resource_filter_preferences = sanitizeResourceFilters(updates.resourceFilters)
  }
  // Always update updated_at timestamp
  payload.updated_at = new Date().toISOString()

  console.log("[upsertSettingsDirect] Payload:", payload)

  if (data) {
    console.log("[upsertSettingsDirect] Updating existing settings, id:", data.id)
    const { error: updateError } = await service.from("settings").update(payload).eq("id", data.id)
    if (updateError) {
      if (isMissingResourceColumnError(updateError) && resourceFilterColumnAvailable) {
        resourceFilterColumnAvailable = false
        const fallbackPayload = { ...payload }
        delete fallbackPayload.resource_filter_preferences
        const { error: retryError } = await service.from("settings").update(fallbackPayload).eq("id", data.id)
        if (retryError) {
          console.error("[upsertSettingsDirect] Update retry error:", retryError)
          throw new Error(`Failed to update settings: ${retryError.message}`)
        }
        console.log("[upsertSettingsDirect] Settings updated without resource filters (column missing)")
        return data.id
      }
      console.error("[upsertSettingsDirect] Update error:", updateError)
      throw new Error(`Failed to update settings: ${updateError.message}`)
    }
    console.log("[upsertSettingsDirect] Settings updated successfully")
    return data.id
  }

  console.log("[upsertSettingsDirect] No existing settings, creating new one")
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  const fullPayload: Database["public"]["Tables"]["settings"]["Insert"] = {
    id,
    project_types: updates.projectTypes ?? [],
    dev_modes: updates.devModes ?? [],
    tags: updates.tags ?? [],
    work_hours_per_day: updates.workHoursPerDay ?? 8,
    work_days_by_month: (updates.workDaysByMonth ?? {}) as any,
    created_at: now,
    updated_at: now,
    resource_filter_preferences: resourceFilterColumnAvailable ? sanitizeResourceFilters(updates.resourceFilters) : undefined,
  }
  
    const { error: insertError } = await service.from("settings").insert(fullPayload)
    if (insertError) {
      if (isMissingResourceColumnError(insertError) && resourceFilterColumnAvailable) {
        resourceFilterColumnAvailable = false
        const fallbackPayload = { ...fullPayload }
        delete fallbackPayload.resource_filter_preferences
      const { error: retryError } = await service.from("settings").insert(fallbackPayload)
      if (retryError) {
        console.error("[upsertSettingsDirect] Insert retry error:", retryError)
        throw new Error(`Failed to insert settings: ${retryError.message}`)
      }
      return id
    }
    console.error("[upsertSettingsDirect] Insert error:", insertError)
    throw new Error(`Failed to insert settings: ${insertError.message}`)
  }
  console.log("[upsertSettingsDirect] Settings inserted successfully, id:", id)
  return id
}

/**
 * @swagger
 * /api/settings:
 *   get:
 *     summary: Get system settings
 *     description: Retrieve current system settings including project types, dev modes, tags, work hours, and work days
 *     tags:
 *       - Settings
 *     responses:
 *       200:
 *         description: Settings retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Settings'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
export async function GET() {
  try {
    // Check if user has settings access permission
    // settings_menu_access == TRUE allows GET, PUT, DELETE
    try {
      await requireSettingsAccess()
    } catch (authErr) {
      // Authorization errors should return 401/403, not 500
      const handled = handleAuthorizationError(authErr)
      if (handled) return handled
      // If it's not an AuthorizationError, re-throw to be caught below
      throw authErr
    }

    const settings = (await fetchSettingsDirect()) ?? DEFAULT_SETTINGS
    return NextResponse.json(settings)
  } catch (error) {
    console.error("[Settings API GET] Error:", {
      error,
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    })

    // Try to handle as authorization error first
    const authError = handleAuthorizationError(error)
    if (authError) return authError

    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    const errorStack = error instanceof Error ? error.stack : undefined
    return NextResponse.json(
      { error: "Failed to fetch settings", message: errorMessage, stack: errorStack },
      { status: 500 },
    )
  }
}

/**
 * @swagger
 * /api/settings:
 *   put:
 *     summary: Update system settings
 *     description: Update system settings. Only users with settings access permission can modify settings.
 *     tags:
 *       - Settings
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SettingsUpdatePayload'
 *     responses:
 *       200:
 *         description: Settings updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Settings'
 *       400:
 *         description: Invalid request body
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Permission denied
 *       500:
 *         description: Internal server error
 */
export async function PUT(request: NextRequest) {
  try {
    console.log("[Settings API PUT] Starting PUT request")
    
    const { personId } = await requireSettingsAccess()
    console.log("[Settings API PUT] Auth check passed, personId:", personId)

    const body = await request.json()
    console.log("[Settings API PUT] Request body:", body)
    
    const validated = updateSettingsSchema.parse(body)
    console.log("[Settings API PUT] Validation passed")

    const currentSettings = (await fetchSettingsDirect()) ?? DEFAULT_SETTINGS
    console.log("[Settings API PUT] Current settings fetched")
    
    const updatedSettings: Partial<Settings> = {
      ...currentSettings,
      ...validated,
    }

    console.log("[Settings API PUT] Upserting settings")
    await upsertSettingsDirect(updatedSettings)
    console.log("[Settings API PUT] Settings upserted successfully")

    const finalSettings = await fetchSettingsDirect()
    console.log("[Settings API PUT] Returning final settings")
    return NextResponse.json(finalSettings)
  } catch (error) {
    console.error("[Settings API PUT] Error details:", {
      error,
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    })

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid request body", details: error.errors }, { status: 400 })
    }

    const authError = handleAuthorizationError(error)
    if (authError) {
      console.log("[Settings API PUT] Authorization error handled:", authError.status)
      return authError
    }

    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    const errorStack = error instanceof Error ? error.stack : undefined
    return NextResponse.json(
      { error: "Failed to update settings", message: errorMessage, stack: errorStack },
      { status: 500 },
    )
  }
}
