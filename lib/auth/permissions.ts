/**
 * Permission checking utilities for fine-grained access control
 * 
 * This module provides utilities to check user permissions based on the
 * 7 permission types defined in the PRD:
 * 1. viewAllPersonalWork (personal_work_access)
 * 2. accessProjectManagement (project_menu_access)
 * 3. viewProjectCosts (project_cost_access)
 * 4. accessCompanyManagement (client_menu_access)
 * 5. accessPeopleManagement (workforce_menu_access)
 * 6. accessAdminDashboard (manager_dashboard_access)
 * 7. accessSettings (settings_menu_access)
 */

import type { Session } from "@supabase/supabase-js"
import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/types.gen"
import { AuthorizationError, handleAuthorizationError } from "@/lib/supabase/permissions"

async function getServerSupabaseClient() {
  const mod = await import("@/lib/supabase/server")
  if (typeof (mod as any).getServerSupabaseClient === "function") {
    return (mod as any).getServerSupabaseClient()
  }
  if (typeof (mod as any).createScopedServerClient === "function") {
    return (mod as any).createScopedServerClient()
  }
  throw new Error("No server Supabase client factory exported from '@/lib/supabase/server'")
}

export type PermissionType =
  | "viewAllPersonalWork"
  | "accessProjectManagement"
  | "viewProjectCosts"
  | "accessCompanyManagement"
  | "accessPeopleManagement"
  | "accessAdminDashboard"
  | "accessSettings"

type PermissionRow = Database["public"]["Tables"]["person_permissions"]["Row"]

const PERMISSION_COLUMN_CANDIDATES: Record<PermissionType, readonly string[]> = {
  viewAllPersonalWork: ["personal_work_access", "view_all_personal_work", "access_personal_work"],
  accessProjectManagement: ["project_menu_access", "access_project_management"],
  viewProjectCosts: ["project_cost_access", "view_project_costs", "access_project_costs"],
  accessCompanyManagement: ["client_menu_access", "access_company_management"],
  accessPeopleManagement: ["workforce_menu_access", "access_people_management"],
  accessAdminDashboard: ["manager_dashboard_access", "access_admin_dashboard"],
  accessSettings: ["settings_menu_access", "access_settings"],
}

export function resolvePermissionValue(
  row: Partial<PermissionRow> | Record<string, unknown> | null,
  permission: PermissionType,
) {
  if (!row) {
    return false
  }

  const record = row as Record<string, unknown>

  for (const column of PERMISSION_COLUMN_CANDIDATES[permission]) {
    if (record[column] !== undefined) {
      return Boolean(record[column])
    }
  }

  return false
}

export interface PermissionCheckResult {
  allowed: boolean
  personId?: string
  error?: string
}

/**
 * Get person ID from user email (client-side)
 */
async function getPersonIdByEmail(email: string): Promise<string | null> {
  const supabase = getBrowserSupabaseClient()
  const { data, error } = await supabase.from("people").select("id").eq("email", email).single()

  if (error || !data) {
    return null
  }

  return data.id
}

/**
 * Get person ID from user email (server-side)
 */
async function getPersonIdByEmailServer(email: string): Promise<string | null> {
  try {
    const supabase = await getServerSupabaseClient()
    const { data, error } = await supabase.from("people").select("id").eq("email", email).maybeSingle()

    if (error) {
      console.error("[getPersonIdByEmailServer] Database error:", error)
      return null
    }

    if (!data) {
      console.warn("[getPersonIdByEmailServer] Person not found for email:", email)
      return null
    }

    return data.id
  } catch (error) {
    console.error("[getPersonIdByEmailServer] Unexpected error:", error)
    return null
  }
}

/**
 * Check if user has a specific permission (client-side)
 */
export async function hasPermission(
  session: Session | null,
  permission: PermissionType,
): Promise<PermissionCheckResult> {
  if (!session?.user?.email) {
    return { allowed: false, error: "No session" }
  }

  const personId = await getPersonIdByEmail(session.user.email)
  if (!personId) {
    return { allowed: false, error: "Person not found" }
  }

  const supabase = getBrowserSupabaseClient()
  const { data, error } = await supabase
    .from("person_permissions")
    .select("*")
    .eq("person_id", personId)
    .maybeSingle()

  if (error) {
    return { allowed: false, error: error?.message ?? "Permission check failed", personId }
  }

  const allowed = resolvePermissionValue(data ?? null, permission)
  return { allowed, personId }
}

/**
 * Check if user has a specific permission (server-side)
 */
export async function hasPermissionServer(
  session: Session | null,
  permission: PermissionType,
): Promise<PermissionCheckResult> {
  if (!session?.user?.email) {
    return { allowed: false, error: "No session" }
  }

  console.log("[hasPermissionServer] Checking permission:", permission, "for:", session.user.email)
  const personId = await getPersonIdByEmailServer(session.user.email)
  if (!personId) {
    console.error("[hasPermissionServer] Person not found for email:", session.user.email)
    return { allowed: false, error: "Person not found" }
  }

  console.log("[hasPermissionServer] Person ID found:", personId)
  const supabase = await getServerSupabaseClient()
  const { data, error } = await supabase
    .from("person_permissions")
    .select("*")
    .eq("person_id", personId)
    .maybeSingle()

  if (error) {
    console.error("[hasPermissionServer] Database error:", error)
    return { allowed: false, error: error?.message ?? "Permission check failed", personId }
  }

  console.log("[hasPermissionServer] Permission data:", data)
  const allowed = resolvePermissionValue(data ?? null, permission)
  console.log("[hasPermissionServer] Permission result:", allowed, "for", permission)
  return { allowed, personId }
}

/**
 * Require a specific permission (server-side) - throws AuthorizationError if not allowed
 */
export async function requirePermission(
  session: Session | null,
  permission: PermissionType,
): Promise<{ session: Session; personId: string }> {
  if (!session) {
    throw new AuthorizationError("Unauthorized", 401)
  }

  const result = await hasPermissionServer(session, permission)

  if (!result.allowed) {
    throw new AuthorizationError(
      result.error ?? `Permission denied: ${permission}`,
      result.error === "Person not found" ? 403 : 403,
    )
  }

  if (!result.personId) {
    throw new AuthorizationError("Person ID not found", 403)
  }

  return { session, personId: result.personId }
}

/**
 * Check multiple permissions at once (client-side)
 */
export async function hasPermissions(
  session: Session | null,
  permissions: PermissionType[],
): Promise<Record<PermissionType, boolean>> {
  const results: Record<PermissionType, boolean> = {} as Record<PermissionType, boolean>

  await Promise.all(
    permissions.map(async (permission) => {
      const result = await hasPermission(session, permission)
      results[permission] = result.allowed
    }),
  )

  return results
}

/**
 * Check multiple permissions at once (server-side)
 */
export async function hasPermissionsServer(
  session: Session | null,
  permissions: PermissionType[],
): Promise<Record<PermissionType, boolean>> {
  const results: Record<PermissionType, boolean> = {} as Record<PermissionType, boolean>

  await Promise.all(
    permissions.map(async (permission) => {
      const result = await hasPermissionServer(session, permission)
      results[permission] = result.allowed
    }),
  )

  return results
}

/**
 * Require at least one of the specified permissions (server-side)
 */
export async function requireAnyPermission(
  session: Session | null,
  permissions: PermissionType[],
): Promise<{ session: Session; personId: string }> {
  if (!session) {
    throw new AuthorizationError("Unauthorized", 401)
  }

  const results = await hasPermissionsServer(session, permissions)
  const hasAny = Object.values(results).some((allowed) => allowed)

  if (!hasAny) {
    throw new AuthorizationError(`Permission denied: requires one of ${permissions.join(", ")}`, 403)
  }

  // Get person ID for the first permission check
  const firstResult = await hasPermissionServer(session, permissions[0])
  if (!firstResult.personId) {
    throw new AuthorizationError("Person ID not found", 403)
  }

  return { session, personId: firstResult.personId }
}

/**
 * Require all of the specified permissions (server-side)
 */
export async function requireAllPermissions(
  session: Session | null,
  permissions: PermissionType[],
): Promise<{ session: Session; personId: string }> {
  if (!session) {
    throw new AuthorizationError("Unauthorized", 401)
  }

  const results = await hasPermissionsServer(session, permissions)
  const hasAll = Object.values(results).every((allowed) => allowed)

  if (!hasAll) {
    const missing = permissions.filter((p) => !results[p])
    throw new AuthorizationError(`Permission denied: missing ${missing.join(", ")}`, 403)
  }

  // Get person ID for the first permission check
  const firstResult = await hasPermissionServer(session, permissions[0])
  if (!firstResult.personId) {
    throw new AuthorizationError("Person ID not found", 403)
  }

  return { session, personId: firstResult.personId }
}

// Convenience functions for each permission type (server-side)
// These functions get the session first, then check permissions
export async function requirePeopleManagementAccess() {
  const supabase = await getServerSupabaseClient()
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error) {
    throw new AuthorizationError(error.message, 401)
  }

  if (!session) {
    throw new AuthorizationError("Unauthorized", 401)
  }

  return requirePermission(session, "accessPeopleManagement")
}

export async function requireProjectManagementAccess() {
  const supabase = await getServerSupabaseClient()
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error) {
    throw new AuthorizationError(error.message, 401)
  }

  if (!session) {
    throw new AuthorizationError("Unauthorized", 401)
  }

  return requirePermission(session, "accessProjectManagement")
}

export async function requireCompanyManagementAccess() {
  const supabase = await getServerSupabaseClient()
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error) {
    throw new AuthorizationError(error.message, 401)
  }

  if (!session) {
    throw new AuthorizationError("Unauthorized", 401)
  }

  return requirePermission(session, "accessCompanyManagement")
}

export async function requireAdminDashboardAccess() {
  const supabase = await getServerSupabaseClient()
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession()

  if (error) {
    throw new AuthorizationError(error.message, 401)
  }

  if (!session) {
    throw new AuthorizationError("Unauthorized", 401)
  }

  return requirePermission(session, "accessAdminDashboard")
}

export async function requireSettingsAccess() {
  try {
    console.log("[requireSettingsAccess] Starting...")
    const supabase = await getServerSupabaseClient()
    console.log("[requireSettingsAccess] Supabase client created")
    
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error) {
      console.error("[requireSettingsAccess] Session error:", error)
      throw new AuthorizationError(error.message, 401)
    }

    if (!session) {
      console.error("[requireSettingsAccess] No session found")
      throw new AuthorizationError("Unauthorized", 401)
    }

    console.log("[requireSettingsAccess] Session found, email:", session.user.email)
    const result = await requirePermission(session, "accessSettings")
    console.log("[requireSettingsAccess] Permission check passed, personId:", result.personId)
    return result
  } catch (error) {
    console.error("[requireSettingsAccess] Error details:", {
      error,
      name: error instanceof Error ? error.name : "Unknown",
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    })
    // Re-throw AuthorizationError as-is
    if (error instanceof AuthorizationError) {
      throw error
    }
    // Wrap other errors
    throw new AuthorizationError(
      error instanceof Error ? error.message : "Permission check failed",
      500,
    )
  }
}

// Re-export for convenience
export { handleAuthorizationError }
