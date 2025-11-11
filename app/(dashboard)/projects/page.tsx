"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { ProjectsList } from "@/components/projects/projects-list"
import { ProjectDetailView } from "@/components/projects/project-detail-view"
import { ProjectFormDialog } from "@/components/projects/project-form-dialog"
import { useProjectsQuery, useCreateProject, useUpdateProject } from "@/lib/hooks/api/use-projects"
import { useContractsQuery, useCreateContract, useUpdateContract } from "@/lib/hooks/api/use-contracts"
import { useCompanies, useCreateCompany } from "@/lib/hooks/api/use-companies"
import { usePeopleQuery } from "@/lib/hooks/api/use-people"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { useStore } from "@/lib/hooks/use-store"
import type { Project, Contract, Company } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

export default function ProjectsPage() {
  const { data: projects = [], isLoading: projectsLoading } = useProjectsQuery()
  const { data: contracts = [] } = useContractsQuery()
  const { companies } = useCompanies()
  const { data: people = [] } = usePeopleQuery()
  const { settings } = useSettings()
  const { auditLogs } = useStore() // TODO: Create useAuditLogsQuery hook
  const createProject = useCreateProject()
  const updateProject = useUpdateProject()
  const createContract = useCreateContract()
  const updateContract = useUpdateContract()
  const createCompany = useCreateCompany()
  const { toast } = useToast()
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const handleRowClick = (project: Project) => {
    setSelectedProject(project)
  }

  const handleUpdate = async (projectId: string, updates: Partial<Project>) => {
    try {
      await updateProject.mutateAsync({ id: projectId, updates })
      if (selectedProject?.id === projectId) {
        const updated = projects.find((p) => p.id === projectId)
        if (updated) setSelectedProject(updated)
      }
      toast({
        title: "Update Complete",
        description: "Project information has been updated.",
      })
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update project.",
        variant: "destructive",
      })
    }
  }

  const handleUpdateContract = async (contractId: string, updates: Partial<Contract>) => {
    try {
      await updateContract.mutateAsync({ id: contractId, updates })
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update contract.",
        variant: "destructive",
      })
    }
  }

  const handleCreate = async (contractData: Omit<Contract, "id" | "createdAt" | "updatedAt">) => {
    try {
      const contractId = crypto.randomUUID()
      const projectId = crypto.randomUUID()

      const newContract: Contract = {
        ...contractData,
        id: contractId,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      const newProject: Project = {
        id: projectId,
        contractId: contractId,
        name: contractData.projectName,
        status: "진행",
        workItems: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      await createContract.mutateAsync(newContract)
      await createProject.mutateAsync(newProject)

      toast({
        title: "Registration Complete",
        description: "New project and contract have been registered.",
      })
      setDialogOpen(false)
    } catch (error) {
      toast({
        title: "Registration Failed",
        description: error instanceof Error ? error.message : "Failed to register project and contract.",
        variant: "destructive",
      })
    }
  }

  const handleAddCompany = async (companyData: Omit<Company, "id" | "createdAt" | "updatedAt">) => {
    try {
      const newCompany: Company = {
        ...companyData,
        id: crypto.randomUUID(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      await createCompany.mutateAsync(newCompany)
      return newCompany
    } catch (error) {
      toast({
        title: "Registration Failed",
        description: error instanceof Error ? error.message : "Failed to register company.",
        variant: "destructive",
      })
      throw error
    }
  }

  if (projectsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading projects...</p>
      </div>
    )
  }

  if (selectedProject) {
    return (
      <ProjectDetailView
        project={selectedProject}
        contracts={contracts}
        people={people}
        settings={settings}
        auditLogs={auditLogs}
        onUpdate={handleUpdate}
        onUpdateContract={handleUpdateContract}
        onBack={() => setSelectedProject(null)}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Project Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Total {projects.length} projects</p>
        </div>
        <Button className="gap-2" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Project
        </Button>
      </div>

      <ProjectsList
        projects={projects}
        contracts={contracts}
        companies={companies}
        people={people}
        onRowClick={handleRowClick}
      />

      <ProjectFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        companies={companies}
        people={people}
        settings={settings}
        onSubmit={handleCreate}
        onAddCompany={handleAddCompany}
      />
    </div>
  )
}
