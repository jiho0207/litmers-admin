import type { UseMutationResult, UseQueryOptions } from "@tanstack/react-query"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { Milestone } from "@/lib/types"
import { PROJECTS_QUERY_KEY } from "./use-projects"

const MILESTONES_QUERY_KEY = ["milestones"] as const

async function fetchMilestones(contractId: string): Promise<Milestone[]> {
  const response = await fetch(`/api/milestones?contractId=${contractId}`)
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Failed to fetch milestones" }))
    throw new Error(error.error || "Failed to fetch milestones")
  }
  const data = await response.json()
  return data.map((m: any) => ({
    id: m.id,
    kind: m.kind,
    dueDate: m.due_date ? new Date(m.due_date) : undefined,
    amount: m.amount,
    paid: m.paid,
    paidDate: m.paid_date ? new Date(m.paid_date) : undefined,
    memo: m.memo ?? undefined,
  }))
}

// Format date in local timezone to avoid timezone offset issues
function formatLocalDate(date: Date | string | undefined): string | undefined {
  if (!date) return undefined
  const dateObj = typeof date === "string" ? new Date(date) : date
  const year = dateObj.getFullYear()
  const month = String(dateObj.getMonth() + 1).padStart(2, "0")
  const day = String(dateObj.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

async function createMilestone(milestone: Omit<Milestone, "id"> & { contractId: string }): Promise<Milestone> {
  const response = await fetch("/api/milestones", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contractId: milestone.contractId,
      kind: milestone.kind,
      dueDate: formatLocalDate(milestone.dueDate),
      amount: milestone.amount,
      paid: milestone.paid ?? false,
      paidDate: formatLocalDate(milestone.paidDate),
      memo: milestone.memo,
    }),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Failed to create milestone" }))
    throw new Error(error.error || "Failed to create milestone")
  }
  const data = await response.json()
  return {
    id: data.id,
    kind: data.kind,
    dueDate: data.due_date ? new Date(data.due_date) : undefined,
    amount: data.amount,
    paid: data.paid,
    paidDate: data.paid_date ? new Date(data.paid_date) : undefined,
    memo: data.memo ?? undefined,
  }
}

async function updateMilestone(milestoneId: string, updates: Partial<Milestone>): Promise<Milestone> {
  const response = await fetch(`/api/milestones/${milestoneId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: updates.kind,
      dueDate: formatLocalDate(updates.dueDate),
      amount: updates.amount,
      paid: updates.paid,
      paidDate: formatLocalDate(updates.paidDate),
      memo: updates.memo,
    }),
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Failed to update milestone" }))
    throw new Error(error.error || "Failed to update milestone")
  }
  const data = await response.json()
  return {
    id: data.id,
    kind: data.kind,
    dueDate: data.due_date ? new Date(data.due_date) : undefined,
    amount: data.amount,
    paid: data.paid,
    paidDate: data.paid_date ? new Date(data.paid_date) : undefined,
    memo: data.memo ?? undefined,
  }
}

async function deleteMilestone(milestoneId: string): Promise<void> {
  const response = await fetch(`/api/milestones/${milestoneId}`, {
    method: "DELETE",
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Failed to delete milestone" }))
    throw new Error(error.error || "Failed to delete milestone")
  }
}

export function useMilestonesQuery(contractId: string, options?: UseQueryOptions<Milestone[]>) {
  return useQuery({
    queryKey: [...MILESTONES_QUERY_KEY, contractId],
    queryFn: () => fetchMilestones(contractId),
    enabled: !!contractId,
    ...options,
  })
}

export function useCreateMilestone(): UseMutationResult<Milestone, Error, Omit<Milestone, "id"> & { contractId: string }> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createMilestone,
    onSuccess: async (data, variables) => {
      // Invalidate milestones query for this contract
      await queryClient.invalidateQueries({ queryKey: [...MILESTONES_QUERY_KEY, variables.contractId], refetchType: "active" })
      // Also invalidate contracts query to update contract amount
      await queryClient.invalidateQueries({ queryKey: ["contracts"], refetchType: "active" })
      // Invalidate projects query to refresh milestone data in projects
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY, refetchType: "active" })
    },
  })
}

export function useUpdateMilestone(): UseMutationResult<Milestone, Error, { id: string; updates: Partial<Milestone> }> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }) => updateMilestone(id, updates),
    onSuccess: async (data) => {
      // Need to get contract_id to invalidate the right query
      // For now, invalidate all milestone queries (could be optimized)
      await queryClient.invalidateQueries({ queryKey: MILESTONES_QUERY_KEY, refetchType: "active" })
      // Also invalidate contracts query to update contract amount
      await queryClient.invalidateQueries({ queryKey: ["contracts"], refetchType: "active" })
      // Invalidate projects query to refresh milestone data in projects
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY, refetchType: "active" })
    },
  })
}

export function useDeleteMilestone(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteMilestone,
    onSuccess: async () => {
      // Invalidate all milestone queries (could be optimized to specific contract)
      await queryClient.invalidateQueries({ queryKey: MILESTONES_QUERY_KEY, refetchType: "active" })
      // Also invalidate contracts query to update contract amount
      await queryClient.invalidateQueries({ queryKey: ["contracts"], refetchType: "active" })
      // Invalidate projects query to refresh milestone data in projects
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY, refetchType: "active" })
    },
  })
}

