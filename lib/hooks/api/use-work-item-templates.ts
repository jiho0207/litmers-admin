import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from "@tanstack/react-query"

import type { WorkItemTemplate } from "@/lib/types"
import {
  createWorkItemTemplate,
  deleteWorkItemTemplate,
  fetchWorkItemTemplates,
  updateWorkItemTemplate,
} from "@/lib/supabase/repositories"

const WORK_ITEM_TEMPLATES_QUERY_KEY = ["work-item-templates"] as const

export function useWorkItemTemplates(): UseQueryResult<WorkItemTemplate[]> {
  return useQuery({
    queryKey: WORK_ITEM_TEMPLATES_QUERY_KEY,
    queryFn: fetchWorkItemTemplates,
  })
}

export function useCreateWorkItemTemplate(): UseMutationResult<
  WorkItemTemplate,
  Error,
  Omit<WorkItemTemplate, "id" | "createdAt" | "updatedAt">
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (template) => createWorkItemTemplate(template),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WORK_ITEM_TEMPLATES_QUERY_KEY })
    },
  })
}

export function useUpdateWorkItemTemplate(): UseMutationResult<
  WorkItemTemplate,
  Error,
  { id: string; updates: Partial<Omit<WorkItemTemplate, "id" | "createdAt" | "updatedAt">> }
> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }) => updateWorkItemTemplate(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WORK_ITEM_TEMPLATES_QUERY_KEY })
    },
  })
}

export function useDeleteWorkItemTemplate(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteWorkItemTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: WORK_ITEM_TEMPLATES_QUERY_KEY })
    },
  })
}
