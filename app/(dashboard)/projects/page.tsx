"use client"

import { useCallback, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { ProjectsList } from "@/components/projects/projects-list"
import { ProjectDetailView } from "@/components/projects/project-detail-view"
import { ProjectFormDialog } from "@/components/projects/project-form-dialog"
import { useProjectsQuery, useCreateProject, useUpdateProject, useDeleteProject } from "@/lib/hooks/api/use-projects"
import { useContractsQuery, useCreateContract, useUpdateContract } from "@/lib/hooks/api/use-contracts"
import { useCompanies, useCreateCompany } from "@/lib/hooks/api/use-companies"
import { usePeopleQuery } from "@/lib/hooks/api/use-people"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { useStore } from "@/lib/hooks/use-store"
import { useAssignmentNotifications, type AssignmentEvent } from "@/lib/hooks/use-assignment-notifications"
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
  const deleteProject = useDeleteProject()
  const createContract = useCreateContract()
  const updateContract = useUpdateContract()
  const createCompany = useCreateCompany()
  const { toast } = useToast()
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const assignmentNotificationHandler = useCallback(
    (event: AssignmentEvent) => {
      const person = people.find((p) => p.id === event.workItem.assigneeId)
      const projectName = projects.find((proj) => proj.id === event.workItem.projectId)?.name ?? "프로젝트"
      const verbMap: Record<AssignmentEvent["type"], string> = {
        INSERT: "배정되었습니다",
        UPDATE: "수정되었습니다",
        DELETE: "삭제되었습니다",
      }
      toast({
        title: "작업 배정 알림",
        description: `${projectName} · ${event.workItem.title} (${person?.name ?? "담당자"})가 ${verbMap[event.type]}`,
      })
    },
    [people, projects, toast],
  )
  useAssignmentNotifications(assignmentNotificationHandler, true)
  const selectedProject = useMemo(
    () => (selectedProjectId ? projects.find((project) => project.id === selectedProjectId) ?? null : null),
    [projects, selectedProjectId],
  )

  const handleRowClick = (project: Project) => {
    setSelectedProjectId(project.id)
  }

  const handleUpdate = async (projectId: string, updates: Partial<Project>) => {
    try {
      const updated = await updateProject.mutateAsync({ id: projectId, updates })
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
        projectId: projectId,
        amount: (contractData.milestones ?? []).reduce((sum, milestone) => sum + milestone.amount, 0),
        milestones: contractData.milestones ?? [], // Add milestones to contract
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      const newProject: Project = {
        id: projectId,
        contractIds: [], // Start with empty array - contract will update this after creation
        name: contractData.projectName,
        status: "진행",
        salesOwnerId: contractData.salesOwnerId,
        pmOwnerId: contractData.pmOwnerId,
        companyId: contractData.companyId,
        contractType: contractData.contractType,
        projectTypes: contractData.projectTypes,
        devModes: contractData.devModes,
        amount: (contractData.milestones ?? []).reduce((sum, milestone) => sum + milestone.amount, 0),
        depositDate: contractData.depositDate,
        startDate: contractData.startDate,
        expectedEndDate: contractData.expectedEndDate,
        actualEndDate: contractData.actualEndDate,
        notes: contractData.notes,
        milestones: contractData.milestones ?? [],
        workItems: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      // Create project first with empty contract_ids, then contract (contract will update project's contract_ids)
      await createProject.mutateAsync(newProject)
      await createContract.mutateAsync(newContract)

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

  // Helper function to convert Project to Contract data for editing
  const projectToContractData = (project: Project, contracts: Contract[]): Omit<Contract, "id" | "createdAt" | "updatedAt"> => {
    const contract = contracts.find((c) => project.contractIds.includes(c.id))
    if (!contract) {
      // Fallback to project data if contract not found
      return {
        projectId: project.id,
        projectName: project.name,
        companyId: project.companyId,
        salesOwnerId: project.salesOwnerId,
        pmOwnerId: project.pmOwnerId,
        contractType: project.contractType,
        projectTypes: project.projectTypes,
        devModes: project.devModes,
        amount: project.amount,
        depositDate: project.depositDate,
        startDate: project.startDate,
        expectedEndDate: project.expectedEndDate,
        actualEndDate: project.actualEndDate,
        notes: project.notes,
        milestones: project.milestones,
      }
    }
    return {
      projectId: contract.projectId,
      projectName: contract.projectName,
      companyId: contract.companyId,
      salesOwnerId: contract.salesOwnerId,
      pmOwnerId: contract.pmOwnerId,
      contractType: contract.contractType,
      projectTypes: contract.projectTypes,
      devModes: contract.devModes,
      amount: contract.amount,
      depositDate: contract.depositDate,
      startDate: contract.startDate,
      expectedEndDate: contract.expectedEndDate,
      actualEndDate: contract.actualEndDate,
      notes: contract.notes,
      milestones: contract.milestones,
    }
  }

  const handleEdit = (project: Project) => {
    setEditingProject(project)
    setDialogOpen(true)
  }

  const handleDelete = async (project: Project) => {
    if (!confirm(`Are you sure you want to delete "${project.name}"? This action cannot be undone.`)) {
      return
    }

    try {
      await deleteProject.mutateAsync(project.id)
      toast({
        title: "Delete Complete",
        description: "Project has been deleted.",
      })
      if (selectedProject?.id === project.id) {
        setSelectedProjectId(null)
      }
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: error instanceof Error ? error.message : "Failed to delete project.",
        variant: "destructive",
      })
    }
  }

  const handleUpdateProject = async (contractData: Omit<Contract, "id" | "createdAt" | "updatedAt">) => {
    if (!editingProject) return

    try {
      // Find the contract associated with this project
      const contract = contracts.find((c) => editingProject.contractIds.includes(c.id))
      if (!contract) {
        throw new Error("Contract not found for this project")
      }

      // Update contract
      const contractUpdates: Partial<Contract> = {
        projectName: contractData.projectName,
        companyId: contractData.companyId,
        salesOwnerId: contractData.salesOwnerId,
        pmOwnerId: contractData.pmOwnerId,
        contractType: contractData.contractType,
        projectTypes: contractData.projectTypes,
        devModes: contractData.devModes,
        depositDate: contractData.depositDate,
        startDate: contractData.startDate,
        expectedEndDate: contractData.expectedEndDate,
        actualEndDate: contractData.actualEndDate,
        notes: contractData.notes,
        milestones: contractData.milestones ?? [],
        amount: (contractData.milestones ?? []).reduce((sum, milestone) => sum + milestone.amount, 0),
      }

      await updateContract.mutateAsync({ id: contract.id, updates: contractUpdates })

      // Update project
      const projectUpdates: Partial<Project> = {
        name: contractData.projectName,
        status: editingProject.status, // Keep existing status
      }

      await updateProject.mutateAsync({ id: editingProject.id, updates: projectUpdates })

      toast({
        title: "Update Complete",
        description: "Project and contract have been updated.",
      })
      setDialogOpen(false)
      setEditingProject(null)
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update project and contract.",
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
        allProjects={projects}
        contracts={contracts}
        people={people}
        settings={settings}
        auditLogs={auditLogs}
        onUpdate={handleUpdate}
        onUpdateContract={handleUpdateContract}
        onBack={() => setSelectedProjectId(null)}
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
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      <ProjectFormDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) {
            setEditingProject(null)
          }
        }}
        companies={companies}
        people={people}
        settings={settings}
        onSubmit={editingProject ? handleUpdateProject : handleCreate}
        onAddCompany={handleAddCompany}
        initialData={editingProject ? projectToContractData(editingProject, contracts) : undefined}
      />
    </div>
  )
}
