import { useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query"

import type { WorkItem } from "@/lib/types"
import {
  createWorkItem,
  deleteWorkItem,
  updateWorkItem,
  type WorkItemInsertInput,
  type WorkItemUpdateInput,
} from "@/lib/supabase/repositories"
import { PROJECTS_QUERY_KEY } from "./use-projects"

type CreateVariables = { projectId: string; workItem: WorkItemInsertInput }
type UpdateVariables = { projectId: string; workItemId: string; updates: WorkItemUpdateInput }
type DeleteVariables = { projectId: string; workItemId: string }

export function useCreateWorkItem(): UseMutationResult<WorkItem, Error, CreateVariables> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ projectId, workItem }) => createWorkItem(projectId, workItem),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY, refetchType: "active" })
    },
  })
}

export function useUpdateWorkItem(): UseMutationResult<WorkItem, Error, UpdateVariables> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ workItemId, updates }) => updateWorkItem(workItemId, updates),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY, refetchType: "active" })
    },
  })
}

export function useDeleteWorkItem(): UseMutationResult<void, Error, DeleteVariables> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ workItemId }) => deleteWorkItem(workItemId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY, refetchType: "active" })
    },
  })
}
