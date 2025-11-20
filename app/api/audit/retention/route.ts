import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireAdminDashboardAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const updateSchema = z.object({
  retentionDays: z.enum(["30", "60", "90", "180", "365"]).transform((value) => Number(value)),
  archiveEnabled: z.boolean().optional(),
})

async function fetchPolicy() {
  const service = await getServiceSupabaseClient()
  const { data, error } = await service.from("audit_log_policies").select("*").eq("id", 1).maybeSingle()
  if (error) {
    throw new Error(error.message)
  }
  return data
}

export async function GET() {
  try {
    await requireAdminDashboardAccess()
    const data = await fetchPolicy()
    if (!data) {
      return NextResponse.json({ retentionDays: 180, archiveEnabled: true })
    }
    return NextResponse.json({
      retentionDays: data.retention_days,
      archiveEnabled: data.archive_enabled,
      lastRunAt: data.last_run_at,
      updatedAt: data.updated_at,
    })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("[Audit Retention API] Failed to fetch policy", error)
    return NextResponse.json({ error: "Failed to load retention policy" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAdminDashboardAccess()
    const payload = updateSchema.parse(await request.json())
    const service = await getServiceSupabaseClient()
    const updates: Record<string, unknown> = {
      retention_days: payload.retentionDays,
      updated_at: new Date().toISOString(),
    }
    if (payload.archiveEnabled !== undefined) {
      updates.archive_enabled = payload.archiveEnabled
    }

    const { error } = await service.from("audit_log_policies").update(updates).eq("id", 1)
    if (error) {
      throw new Error(error.message)
    }

    const data = await fetchPolicy()
    return NextResponse.json({
      retentionDays: data?.retention_days ?? payload.retentionDays,
      archiveEnabled: data?.archive_enabled ?? payload.archiveEnabled ?? true,
      lastRunAt: data?.last_run_at ?? null,
      updatedAt: data?.updated_at ?? new Date().toISOString(),
    })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("[Audit Retention API] Failed to update policy", error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid payload", details: error.errors }, { status: 400 })
    }
    return NextResponse.json({ error: "Failed to update retention policy" }, { status: 500 })
  }
}

export async function POST() {
  try {
    await requireAdminDashboardAccess()
    const service = await getServiceSupabaseClient()
    const { data, error } = await service.rpc("apply_audit_log_retention")
    if (error) {
      throw new Error(error.message)
    }
    return NextResponse.json({ deleted: data ?? 0 })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("[Audit Retention API] Failed to apply policy", error)
    return NextResponse.json({ error: "Failed to apply retention policy" }, { status: 500 })
  }
}
