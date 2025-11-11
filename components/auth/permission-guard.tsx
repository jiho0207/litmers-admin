"use client"

import type { ReactNode } from "react"
import { usePermission, usePermissions } from "@/lib/hooks/use-permissions"
import type { PermissionType } from "@/lib/auth/permissions"

type PermissionGuardProps = {
  permission: PermissionType
  children: ReactNode
  fallback?: ReactNode
  showLoading?: boolean
  loadingComponent?: ReactNode
}

/**
 * PermissionGuard - Conditionally renders children based on user permission
 * 
 * @example
 * ```tsx
 * <PermissionGuard permission="accessProjectManagement">
 *   <ProjectManagementButton />
 * </PermissionGuard>
 * ```
 */
export function PermissionGuard({
  permission,
  children,
  fallback = null,
  showLoading = true,
  loadingComponent,
}: PermissionGuardProps) {
  const { loading, allowed, error } = usePermission(permission)

  if (loading && showLoading) {
    return <>{loadingComponent ?? null}</>
  }

  if (error) {
    if (error !== "no-session") {
      console.warn(`Permission check failed for ${permission}:`, error)
    }
    return <>{fallback}</>
  }

  if (!allowed) {
    return <>{fallback}</>
  }

  return <>{children}</>
}

type MultiplePermissionGuardProps = {
  permissions: PermissionType[]
  mode?: "all" | "any"
  children: ReactNode
  fallback?: ReactNode
  showLoading?: boolean
  loadingComponent?: ReactNode
}

/**
 * MultiplePermissionGuard - Conditionally renders children based on multiple permissions
 * 
 * @example
 * ```tsx
 * // Requires ALL permissions
 * <MultiplePermissionGuard permissions={["accessProjectManagement", "viewProjectCosts"]} mode="all">
 *   <CostDetails />
 * </MultiplePermissionGuard>
 * 
 * // Requires ANY permission
 * <MultiplePermissionGuard permissions={["accessProjectManagement", "accessCompanyManagement"]} mode="any">
 *   <SharedButton />
 * </MultiplePermissionGuard>
 * ```
 */
export function MultiplePermissionGuard({
  permissions,
  mode = "all",
  children,
  fallback = null,
  showLoading = true,
  loadingComponent,
}: MultiplePermissionGuardProps) {
  const { loading, permissions: permissionResults, error } = usePermissions(permissions)

  if (loading && showLoading) {
    return <>{loadingComponent ?? null}</>
  }

  if (error) {
    if (error !== "no-session") {
      console.warn(`Permission check failed:`, error)
    }
    return <>{fallback}</>
  }

  const hasPermission =
    mode === "all"
      ? Object.values(permissionResults).every((allowed) => allowed)
      : Object.values(permissionResults).some((allowed) => allowed)

  if (!hasPermission) {
    return <>{fallback}</>
  }

  return <>{children}</>
}

// Specialized Guard Components for common use cases

type SpecializedGuardProps = {
  children: ReactNode
  fallback?: ReactNode
  showLoading?: boolean
  loadingComponent?: ReactNode
}

export function PeopleManagementGuard(props: SpecializedGuardProps) {
  return <PermissionGuard permission="accessPeopleManagement" {...props} />
}

export function ProjectManagementGuard(props: SpecializedGuardProps) {
  return <PermissionGuard permission="accessProjectManagement" {...props} />
}

export function CompanyManagementGuard(props: SpecializedGuardProps) {
  return <PermissionGuard permission="accessCompanyManagement" {...props} />
}

export function AdminDashboardGuard(props: SpecializedGuardProps) {
  return <PermissionGuard permission="accessAdminDashboard" {...props} />
}

export function SettingsGuard(props: SpecializedGuardProps) {
  return <PermissionGuard permission="accessSettings" {...props} />
}

export function ProjectCostsGuard(props: SpecializedGuardProps) {
  return <PermissionGuard permission="viewProjectCosts" {...props} />
}

export function PersonalWorkAccessGuard(props: SpecializedGuardProps) {
  return <PermissionGuard permission="viewAllPersonalWork" {...props} />
}
