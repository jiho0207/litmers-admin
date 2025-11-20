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
    queryFn: async () => {
      console.log("🔍 [useProjectsQuery] Starting query...", { search, simplified })
      try {
        if (search) {
          console.log("🔍 [useProjectsQuery] Using search mode, fetching from API first...")
          const simplified = await fetchProjectsFromApi(search)
          console.log("🔍 [useProjectsQuery] API returned simplified projects:", simplified.length)
          console.log("🔍 [useProjectsQuery] Now fetching full project data...")
          const allProjects = await fetchProjects()
          console.log("🔍 [useProjectsQuery] Full projects fetched:", allProjects.length)
          const filtered = simplified.map((item) => allProjects.find((p) => p.id === item.id)).filter(Boolean) as Project[]
          console.log("✅ [useProjectsQuery] Search results mapped:", filtered.length)
          return filtered
        } else {
          console.log("🔍 [useProjectsQuery] Fetching all projects directly...")
          const projects = await fetchProjects()
          console.log("✅ [useProjectsQuery] Projects fetched successfully:", projects.length)
          return projects
        }
      } catch (error) {
        console.error("❌ [useProjectsQuery] Query failed:", {
          error: error instanceof Error ? {
            name: error.name,
            message: error.message,
            stack: error.stack,
          } : error,
        })
        throw error
      }
    },
    ...options,
  })
}

export function useCreateProject(): UseMutationResult<Project, Error, { projectName: string; companyId: string; pmOwnerId?: string; notes?: string }> {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: { projectName: string; companyId: string; pmOwnerId?: string; notes?: string }) => {
      console.log("📌 useCreateProject calling API with:", values)
      let response: Response
      try {
        response = await fetch("/api/projects", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(values),
        })
      } catch (networkError) {
        console.error("📌 Network error during API call:", networkError)
        throw new Error("네트워크 오류가 발생했습니다. 인터넷 연결을 확인해주세요.")
      }

      if (!response.ok) {
        let errorMessage = "프로젝트 생성에 실패했습니다."
        let errorDetails = ""

        try {
          const errorData = await response.json()
          console.error("📌 API error response:", errorData)
          errorMessage = errorData.error || errorMessage
          errorDetails = errorData.details ? JSON.stringify(errorData.details) : ""
        } catch (parseError) {
          console.error("📌 Failed to parse error response:", parseError)
          // Use status text as fallback
          errorMessage = `HTTP ${response.status}: ${response.statusText}`
        }

        throw new Error(`${errorMessage}${errorDetails ? ` (${errorDetails})` : ""}`)
      }

      let data
      try {
        data = await response.json()
      } catch (parseError) {
        console.error("📌 Failed to parse success response:", parseError)
        throw new Error("서버 응답을 처리하는 중 오류가 발생했습니다.")
      }

      console.log("📌 API response received:", data)

      // Convert API response to Project type
      const project: Project = {
        id: data.id,
        name: data.name,
        contractIds: data.contractIds || [],
        status: data.status,
        salesOwnerId: "", // Will be set by contracts
        pmOwnerId: values.pmOwnerId || "",
        companyId: values.companyId,
        projectTypes: [],
        notes: values.notes,
        workItems: [],
        createdAt: new Date(data.createdAt),
        updatedAt: new Date(data.updatedAt),
      } as Project
    },
    onMutate: async (values) => {
      await queryClient.cancelQueries({ queryKey: PROJECTS_QUERY_KEY })
      const previous = queryClient.getQueryData<Project[]>(PROJECTS_QUERY_KEY)

      // Create optimistic update
      const optimisticProject: Project = {
        id: crypto.randomUUID(),
        name: values.projectName,
        contractIds: [],
        status: "계획",
        salesOwnerId: "",
        pmOwnerId: values.pmOwnerId || "",
        companyId: values.companyId,
        projectTypes: [],
        notes: values.notes,
        workItems: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      queryClient.setQueryData<Project[]>(PROJECTS_QUERY_KEY, (old) => {
        if (!old) {
          return [optimisticProject]
        }
        return [optimisticProject, ...old]
      })
      return { previous, optimisticProject }
    },
    onError: (error, _variables, context) => {
      console.error("📌 useCreateProject onError:", error)
      if (context?.previous) {
        queryClient.setQueryData(PROJECTS_QUERY_KEY, context.previous)
      }
    },
    onSuccess: (created) => {
      console.log("📌 useCreateProject onSuccess - project created:", created)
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
