import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryOptions } from "@tanstack/react-query"

import type { Project } from "@/lib/types"
import { createProject, deleteProject, fetchProjects, updateProject } from "@/lib/supabase/repositories"

export const PROJECTS_QUERY_KEY = ["projects"] as const

async function fetchProjectsFromApi(search?: string): Promise<Array<{ id: string; name: string }>> {
  const params = new URLSearchParams()
  if (search) params.set("search", search)

  const res = await fetch(`/api/projects?${params.toString()}`, { cache: "no-store" })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: "Failed to fetch projects" }))
    throw new Error(error.error || "Failed to fetch projects")
  }
  const data = await res.json()
  return data as Array<{ id: string; name: string }>
}

export function useProjectsQuery(options?: UseQueryOptions<Project[]> & { search?: string; simplified?: boolean }) {
  const search = options?.search
  const simplified = options?.simplified
  
  // If simplified is true, return simplified format for combobox
  if (simplified) {
    return useQuery({
      queryKey: search ? [PROJECTS_QUERY_KEY, "simplified", search] : [PROJECTS_QUERY_KEY, "simplified"],
      queryFn: () => fetchProjectsFromApi(search),
      ...options,
    }) as any // Type assertion needed because return type differs
  }
  
  // Otherwise, return full Project objects
  return useQuery({
    queryKey: search ? [PROJECTS_QUERY_KEY, search] : PROJECTS_QUERY_KEY,
    queryFn: () => (search ? fetchProjectsFromApi(search).then(async (simplified) => {
      // For search results, fetch full project data
      const allProjects = await fetchProjects()
      return simplified.map((item) => allProjects.find((p) => p.id === item.id)).filter(Boolean) as Project[]
    }) : fetchProjects()),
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
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY, refetchType: "active" })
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
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY, refetchType: "active" })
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
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY, refetchType: "active" })
    },
  })
}
