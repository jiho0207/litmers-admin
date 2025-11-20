"use client"

import { useCallback, useMemo, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Plus, FileText, DollarSign, AlertCircle, Users } from "lucide-react"
import { ProjectsList } from "@/components/projects/projects-list"
import { ProjectDetailView } from "@/components/projects/project-detail-view"
import { ProjectFormDialog, type ProjectFormValues } from "@/components/projects/project-form-dialog"
import { KPICard } from "@/components/dashboard/kpi-card"
import { EnhancedPaymentCalendar } from "@/components/dashboard/enhanced-payment-calendar"
import { SettlementList } from "@/components/dashboard/settlement-list"
import { RecentAuditLog } from "@/components/dashboard/recent-audit-log"
import { DashboardFilters } from "@/components/dashboard/dashboard-filters"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useProjectsQuery, useCreateProject, useUpdateProject, useDeleteProject } from "@/lib/hooks/api/use-projects"
import { useContractsQuery, useUpdateContract } from "@/lib/hooks/api/use-contracts"
import { useCompanies, useCreateCompany } from "@/lib/hooks/api/use-companies"
import { usePeopleQuery } from "@/lib/hooks/api/use-people"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { useStore } from "@/lib/hooks/use-store"
import { useAssignmentNotifications, type AssignmentEvent } from "@/lib/hooks/use-assignment-notifications"
import { applyDashboardProjectFilters, useDashboardKpis } from "@/lib/hooks/api/use-dashboard-kpis"
import { formatCurrency } from "@/lib/utils/format"
import { seedData } from "@/lib/seed-data"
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
  const updateContract = useUpdateContract()
  const createCompany = useCreateCompany()
  const { toast } = useToast()
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)

  // Project Dashboard state
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    to: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0),
  })
  const [selectedProjects, setSelectedProjects] = useState<string[]>([])
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [selectedPM, setSelectedPM] = useState("all")

  useEffect(() => {
    if (projects.length === 0) {
      seedData()
    }
  }, [projects.length])

  const projectFilterKey = useMemo(() => selectedProjects.slice().sort().join(","), [selectedProjects])

  const kpiFilters = useMemo(
    () => ({
      projectIds: [...selectedProjects],
      status: selectedStatus,
      pmId: selectedPM,
      from: dateRange.from,
      to: dateRange.to,
    }),
    [projectFilterKey, selectedStatus, selectedPM, dateRange.from, dateRange.to],
  )

  const filteredProjects = useMemo(
    () => applyDashboardProjectFilters(projects, kpiFilters),
    [projects, kpiFilters],
  )

  const { data: kpis, isFetching: isKpiLoading } = useDashboardKpis(kpiFilters)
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

  const toProjectFormValues = (project?: Project | null): ProjectFormValues => ({
    projectName: project?.name ?? "",
    companyId: project?.companyId ?? "",
    pmOwnerId: project?.pmOwnerId ?? "",
    notes: project?.notes ?? "",
  })

  const handleProjectFormSubmit = async (values: ProjectFormValues) => {
    if (editingProject) {
      try {
        await updateProject.mutateAsync({
          id: editingProject.id,
          updates: {
            name: values.projectName.trim(),
            companyId: values.companyId,
            pmOwnerId: values.pmOwnerId,
            notes: values.notes,
          },
        })
        toast({
          title: "Update Complete",
          description: "Project has been updated.",
        })
        setDialogOpen(false)
        setEditingProject(null)
      } catch (error) {
        toast({
          title: "Update Failed",
          description: error instanceof Error ? error.message : "Failed to update project.",
          variant: "destructive",
        })
      }
      return
    }

    try {
      const newProject: Project = {
        id: crypto.randomUUID(),
        name: values.projectName.trim(),
        contractIds: [],
        status: "계획",
        salesOwnerId: "",
        pmOwnerId: values.pmOwnerId,
        companyId: values.companyId,
        projectTypes: [],
        notes: values.notes,
        workItems: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Project

      await createProject.mutateAsync(newProject)
      toast({
        title: "Registration Complete",
        description: "New project has been registered.",
      })
      setDialogOpen(false)
    } catch (error) {
      toast({
        title: "Registration Failed",
        description: error instanceof Error ? error.message : "Failed to register project.",
        variant: "destructive",
      })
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
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Project Management</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage projects and view project analytics</p>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-6">
        <TabsList>
          <TabsTrigger value="dashboard">Project Dashboard</TabsTrigger>
          <TabsTrigger value="list">Project List</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-6">
          <DashboardFilters
            projects={projects}
            people={people}
            dateRange={dateRange}
            selectedProjects={selectedProjects}
            selectedStatus={selectedStatus}
            selectedPM={selectedPM}
            onDateRangeChange={setDateRange}
            onProjectsChange={setSelectedProjects}
            onStatusChange={setSelectedStatus}
            onPMChange={setSelectedPM}
          />

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <KPICard
              title="Active Projects"
              value={isKpiLoading ? "…" : kpis.activeProjects}
              icon={FileText}
              description="Currently in progress"
            />
            <KPICard
              title="Total Contract Price"
              value={isKpiLoading ? "…" : formatCurrency(kpis.totalContractPrice)}
              icon={DollarSign}
              description="Selected projects"
            />
            <KPICard
              title="Total Unpaid Balance"
              value={isKpiLoading ? "…" : formatCurrency(kpis.totalUnpaidBalance)}
              icon={AlertCircle}
              description="Unpaid amount"
            />
            <KPICard
              title="Workforce Availability"
              value={isKpiLoading ? "…" : `${Math.round(kpis.workforceAvailability)}%`}
              icon={Users}
              description="Next 4 weeks average"
            />
          </div>

          <Tabs defaultValue="calendar" className="space-y-4">
            <TabsList>
              <TabsTrigger value="calendar">Payment Calendar</TabsTrigger>
              <TabsTrigger value="settlement">Settlement List</TabsTrigger>
              <TabsTrigger value="changelog">Change Log</TabsTrigger>
            </TabsList>

            <TabsContent value="calendar">
              <EnhancedPaymentCalendar filteredProjects={filteredProjects} />
            </TabsContent>

            <TabsContent value="settlement">
              <SettlementList filteredProjects={filteredProjects} />
            </TabsContent>

            <TabsContent value="changelog">
              <RecentAuditLog />
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="list" className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
              <h2 className="text-xl font-semibold text-foreground">Project List</h2>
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
        companies={companies.map((company) => ({ id: company.id, name: company.name }))}
        people={people.map((person) => ({ id: person.id, name: person.name, role: person.role }))}
        onSubmit={handleProjectFormSubmit}
        onAddCompany={handleAddCompany}
        initialValues={editingProject ? toProjectFormValues(editingProject) : undefined}
      />
        </TabsContent>
      </Tabs>
    </div>
  )
}
