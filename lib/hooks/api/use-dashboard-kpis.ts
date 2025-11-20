"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { entityKeys } from "@/lib/react-query/hooks"
import { fetchProjects } from "@/lib/supabase/repositories"
import { getSupabaseStore } from "@/lib/store/supabase-store"
import type { Project, WorkItem } from "@/lib/types"

export interface DashboardKpiFilters {
  projectIds?: string[]
  status?: string
  pmId?: string
  from?: Date
  to?: Date
}

export interface DashboardKpiResult {
  activeProjects: number
  totalContractPrice: number
  totalUnpaidBalance: number
  workforceAvailability: number
}

const DEFAULT_KPIS: DashboardKpiResult = {
  activeProjects: 0,
  totalContractPrice: 0,
  totalUnpaidBalance: 0,
  workforceAvailability: 100,
}

export function useDashboardKpis(filters: DashboardKpiFilters) {
  const normalized = useMemo(() => normalizeFilters(filters), [
    (filters.projectIds ?? []).slice().sort().join(","),
    filters.status ?? "all",
    filters.pmId ?? "all",
    filters.from?.toISOString() ?? "",
    filters.to?.toISOString() ?? "",
  ])

  const query = useQuery({
    queryKey: [...entityKeys.dashboard.kpis, normalized],
    queryFn: () => fetchDashboardKpis(normalized),
    staleTime: 5 * 1000,
  })

  return {
    ...query,
    data: query.data ?? DEFAULT_KPIS,
  }
}

export function applyDashboardProjectFilters(projects: Project[], filters: DashboardKpiFilters) {
  return projects.filter((project) => doesProjectMatchFilters(project, filters))
}

type NormalizedFilters = Required<Pick<DashboardKpiFilters, "status" | "pmId">> & {
  projectIds: string[]
  from?: string
  to?: string
}

async function fetchDashboardKpis(filters: NormalizedFilters): Promise<DashboardKpiResult> {
  const projects = await collectProjects()
  const filtered = applyDashboardProjectFilters(projects, {
    projectIds: filters.projectIds,
    status: filters.status,
    pmId: filters.pmId,
    from: filters.from ? new Date(filters.from) : undefined,
    to: filters.to ? new Date(filters.to) : undefined,
  })
  return calculateKpis(filtered)
}

function normalizeFilters(filters: DashboardKpiFilters): NormalizedFilters {
  const projectIds = [...(filters.projectIds ?? [])].sort()
  return {
    projectIds,
    status: filters.status && filters.status !== "" ? filters.status : "all",
    pmId: filters.pmId && filters.pmId !== "" ? filters.pmId : "all",
    from: filters.from ? filters.from.toISOString() : undefined,
    to: filters.to ? filters.to.toISOString() : undefined,
  }
}

async function collectProjects() {
  try {
    return await fetchProjects()
  } catch (error) {
    console.error("[useDashboardKpis] Failed to fetch projects, falling back to local store", error)
    const store = getSupabaseStore()
    return store?.projects ?? []
  }
}

function doesProjectMatchFilters(project: Project, filters: DashboardKpiFilters) {
  if (!project) return false
  const projectIds = filters.projectIds ?? []
  const statusFilter = filters.status ?? "all"
  const pmFilter = filters.pmId ?? "all"

  if (projectIds.length > 0 && !projectIds.includes(project.id)) return false
  if (statusFilter !== "all" && project.status !== statusFilter) return false
  if (pmFilter !== "all" && (project.pmOwnerId ?? "") !== pmFilter) return false

  if (!filters.from && !filters.to) {
    return true
  }

  const rangeFrom = filters.from ?? new Date(0)
  const rangeTo = filters.to ?? new Date("2999-12-31")

  if (!project.milestones || project.milestones.length === 0) {
    return projectIds.length === 0
  }

  return project.milestones.some((milestone) => {
    if (!milestone || !milestone.dueDate) return false
    return milestone.dueDate >= rangeFrom && milestone.dueDate <= rangeTo
  })
}

function calculateKpis(projects: Project[]): DashboardKpiResult {
  const activeProjects = projects.filter((project) => project.status === "진행").length
  const totalContractPrice = projects.reduce((sum, project) => sum + (project.amount ?? 0), 0)

  const totalUnpaidBalance = projects
    .flatMap((project) => project.milestones ?? [])
    .filter((milestone) => milestone && !milestone.paid && typeof milestone.amount === "number")
    .reduce((sum, milestone) => sum + (milestone.amount ?? 0), 0)

  const today = new Date()
  const fourWeeksFromNow = new Date(today)
  fourWeeksFromNow.setDate(today.getDate() + 28)

  const activeWorkItems: WorkItem[] = projects
    .flatMap((project) => project.workItems ?? [])
    .filter((workItem) => {
      if (!workItem || !workItem.start || !workItem.end) return false
      return workItem.start <= fourWeeksFromNow && workItem.end >= today
    })

  const totalWorkload = activeWorkItems.reduce((sum, workItem) => sum + (workItem.workloadPct ?? 0), 0)
  const avgWorkload = activeWorkItems.length > 0 ? totalWorkload / activeWorkItems.length : 0
  const workforceAvailability = Math.max(0, 100 - avgWorkload)

  return {
    activeProjects,
    totalContractPrice,
    totalUnpaidBalance,
    workforceAvailability,
  }
}

