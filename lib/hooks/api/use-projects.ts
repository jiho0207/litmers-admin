import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryOptions } from "@tanstack/react-query"

import type { Project } from "@/lib/types"
import { createProject, deleteProject, fetchProjects, updateProject } from "@/lib/supabase/repositories"

export const PROJECTS_QUERY_KEY = ["projects"] as const

export function useProjectsQuery(options?: UseQueryOptions<Project[]>) {
  return useQuery({
    queryKey: PROJECTS_QUERY_KEY,
    queryFn: fetchProjects,
    ...options,
  })
}

export function useCreateProject(): UseMutationResult<Project, Error, Project> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (project: Project) => createProject(project),
    onMutate: async (project) => {
      await queryClient.cancelQueries({ queryKey: PROJECTS_QUERY_KEY })
      const previous = queryClient.getQueryData<Project[]>(PROJECTS_QUERY_KEY)
      queryClient.setQueryData<Project[]>(PROJECTS_QUERY_KEY, (old) => {
        if (!old) {
          return [project]
        }
        return [project, ...old]
      })
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROJECTS_QUERY_KEY, context.previous)
      }
    },
    onSuccess: (created) => {
      queryClient.setQueryData<Project[]>(PROJECTS_QUERY_KEY, (old) => {
        if (!old) return [created]
        return [created, ...old.filter((p) => p.id !== created.id)]
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY })
    },
  })
}

export function useUpdateProject(): UseMutationResult<Project, Error, { id: string; updates: Partial<Project> }> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Project> }) => updateProject(id, updates),
    onMutate: async ({ id, updates }) => {
      await queryClient.cancelQueries({ queryKey: PROJECTS_QUERY_KEY })
      const previous = queryClient.getQueryData<Project[]>(PROJECTS_QUERY_KEY)
      queryClient.setQueryData<Project[]>(PROJECTS_QUERY_KEY, (old) => {
        if (!old) return old
        return old.map((project) => (project.id === id ? { ...project, ...updates } : project))
      })
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROJECTS_QUERY_KEY, context.previous)
      }
    },
    onSuccess: (updatedProject) => {
      queryClient.setQueryData<Project[]>(PROJECTS_QUERY_KEY, (old) => {
        if (!old) return old
        return old.map((project) => (project.id === updatedProject.id ? updatedProject : project))
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY })
    },
  })
}

export function useDeleteProject(): UseMutationResult<void, Error, string> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteProject(id),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: PROJECTS_QUERY_KEY })
      const previous = queryClient.getQueryData<Project[]>(PROJECTS_QUERY_KEY)
      queryClient.setQueryData<Project[]>(PROJECTS_QUERY_KEY, (old) => old?.filter((project) => project.id !== id))
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROJECTS_QUERY_KEY, context.previous)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY })
    },
  })
}
