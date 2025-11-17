import type { UseMutationResult, UseQueryOptions } from "@tanstack/react-query"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import type { Milestone } from "@/lib/types"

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

async function createMilestone(milestone: Omit<Milestone, "id"> & { contractId: string }): Promise<Milestone> {
  const response = await fetch("/api/milestones", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contractId: milestone.contractId,
      kind: milestone.kind,
      dueDate: milestone.dueDate?.toISOString(),
      amount: milestone.amount,
      paid: milestone.paid ?? false,
      paidDate: milestone.paidDate?.toISOString(),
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
      dueDate: updates.dueDate?.toISOString(),
      amount: updates.amount,
      paid: updates.paid,
      paidDate: updates.paidDate?.toISOString(),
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
    onSuccess: (data, variables) => {
      // Invalidate milestones query for this contract
      queryClient.invalidateQueries({ queryKey: [...MILESTONES_QUERY_KEY, variables.contractId] })
      // Also invalidate contracts query to update contract amount
      queryClient.invalidateQueries({ queryKey: ["contracts"] })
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
      queryClient.invalidateQueries({ queryKey: MILESTONES_QUERY_KEY })
      // Also invalidate contracts query to update contract amount
      queryClient.invalidateQueries({ queryKey: ["contracts"] })
    },
  })
}

export function useDeleteMilestone(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteMilestone,
    onSuccess: () => {
      // Invalidate all milestone queries (could be optimized to specific contract)
      queryClient.invalidateQueries({ queryKey: MILESTONES_QUERY_KEY })
      // Also invalidate contracts query to update contract amount
      queryClient.invalidateQueries({ queryKey: ["contracts"] })
    },
  })
}

