import type { UseQueryOptions } from "@tanstack/react-query"

import type { Project } from "@/lib/types"
import { entityKeys, useEntityMutation, useEntityQuery } from "@/lib/react-query/hooks"
import { createProject, deleteProject, fetchProjects, updateProject } from "@/lib/supabase/repositories"

export function useProjectsQuery(options?: UseQueryOptions<Project[]>) {
  return useEntityQuery(entityKeys.projects.all, fetchProjects, options)
}

export function useCreateProject() {
  return useEntityMutation([entityKeys.projects.all], (project: Project) => createProject(project))
}

export function useUpdateProject() {
  return useEntityMutation(
    [entityKeys.projects.all],
    ({ id, updates }: { id: string; updates: Partial<Project> }) => updateProject(id, updates),
  )
}

export function useDeleteProject() {
  return useEntityMutation([entityKeys.projects.all], (id: string) => deleteProject(id))
}
