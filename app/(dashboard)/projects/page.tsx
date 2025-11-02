"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { ProjectsList } from "@/components/projects/projects-list"
import { ProjectDetailView } from "@/components/projects/project-detail-view"
import { ProjectFormDialog } from "@/components/projects/project-form-dialog"
import { useStore } from "@/lib/hooks/use-store"
import type { Project, Contract, Company } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

export default function ProjectsPage() {
  const { projects, contracts, companies, people, auditLogs, store, settings } = useStore()
  const { toast } = useToast()
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const handleRowClick = (project: Project) => {
    setSelectedProject(project)
  }

  const handleUpdate = (projectId: string, updates: Partial<Project>) => {
    store.updateProject(projectId, updates, "user")
    if (selectedProject?.id === projectId) {
      const updated = projects.find((p) => p.id === projectId)
      if (updated) setSelectedProject(updated)
    }
  }

  const handleUpdateContract = (contractId: string, updates: Partial<Contract>) => {
    store.updateContract(contractId, updates, "user")
  }

  const handleCreate = (contractData: Omit<Contract, "id" | "createdAt" | "updatedAt">) => {
    const contractId = `contract-${Date.now()}`
    const projectId = `project-${Date.now()}`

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

    store.addContract(newContract, "user")
    store.addProject(newProject, "user")

    toast({
      title: "Registration Complete",
      description: "New project and contract have been registered.",
    })
  }

  const handleAddCompany = (companyData: Omit<Company, "id" | "createdAt" | "updatedAt">) => {
    const newCompany: Company = {
      ...companyData,
      id: `company-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    store.addCompany(newCompany, "user")
    return newCompany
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
