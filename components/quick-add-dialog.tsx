"use client"

import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Building2, FolderPlus, ListTodo, DollarSign } from "lucide-react"
import { CompanyFormDialog, type CompanyFormValues } from "@/components/companies/company-form-dialog"
import { ProjectFormDialog, type ProjectFormValues } from "@/components/projects/project-form-dialog"
import { WorkItemDialog } from "@/components/projects/work-item-dialog"
import { PaymentDrawer } from "@/components/dashboard/payment-drawer"
import { ProjectCombobox } from "@/components/ui/project-combobox"
import { Label } from "@/components/ui/label"
import { dataStore } from "@/lib/store"
import type { Company, Person, Settings, Project } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

interface QuickAddDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function QuickAddDialog({ open, onOpenChange }: QuickAddDialogProps) {
  const [companies, setCompanies] = useState<Company[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)

  const [companyDialogOpen, setCompanyDialogOpen] = useState(false)
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)
  const [workItemDialogOpen, setWorkItemDialogOpen] = useState(false)
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false)

  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [showProjectSelector, setShowProjectSelector] = useState(false)

  const { toast } = useToast()

  useEffect(() => {
    const updateData = () => {
      setCompanies(dataStore.companies)
      setPeople(dataStore.people)
      setProjects(dataStore.projects)
      setSettings(dataStore.settings)
    }

    updateData()
    const unsubscribe = dataStore.subscribe(updateData)
    return unsubscribe
  }, [])

  const handleAddCompany = (values: CompanyFormValues) => {
    const newCompany: Company = {
      id: crypto.randomUUID(),
      name: values.name,
      businessRegistrationNumber: values.businessRegistrationNumber,
      notes: values.notes,
      contacts: values.contacts.map((contact, index) => ({
        id: contact.id ?? crypto.randomUUID(),
        name: contact.name,
        phone: contact.phone,
        email: contact.email,
        isPrimary: contact.isPrimary ?? index === 0,
      })),
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    dataStore.addCompany(newCompany)
    toast({
      title: "Client Added",
      description: "New client has been added successfully.",
    })
    return newCompany
  }

  const handleAddProject = async (projectData: ProjectFormValues) => {
    try {
      const newProject: Project = {
        id: crypto.randomUUID(),
        name: projectData.projectName,
        contractIds: [],
        status: "계획",
        salesOwnerId: "",
        pmOwnerId: projectData.pmOwnerId,
        companyId: projectData.companyId,
        projectTypes: [],
        notes: projectData.notes,
        workItems: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      await dataStore.addProject(newProject)
    toast({
      title: "Project Added",
      description: "New project has been added successfully.",
    })
    } catch (error) {
      toast({
        title: "Project Add Failed",
        description: error instanceof Error ? error.message : "Failed to add project.",
        variant: "destructive",
      })
    }
  }

  const handleAddWorkItem = (workItem: any) => {
    const project = projects.find((p) => p.id === selectedProjectId)
    if (!project) return

    const updatedProject = {
      ...project,
      workItems: [...(project.workItems || []), { ...workItem, id: crypto.randomUUID(), projectId: project.id }],
    }

    dataStore.updateProject(updatedProject)
    toast({
      title: "Task Added",
      description: "New task has been added successfully.",
    })
    setSelectedProjectId("")
    setShowProjectSelector(false)
  }

  const handleWorkItemClick = () => {
    if (projects.length === 0) {
      toast({
        title: "No Projects Available",
        description: "Please create a project first before adding tasks.",
        variant: "destructive",
      })
      return
    }
    setShowProjectSelector(true)
    onOpenChange(false)
  }

  const handleProjectSelected = () => {
    if (!selectedProjectId) {
      toast({
        title: "Please Select a Project",
        description: "Please select a project to add the task to.",
        variant: "destructive",
      })
      return
    }
    setShowProjectSelector(false)
    setWorkItemDialogOpen(true)
  }

  const workItemsAcrossProjects = useMemo(
    () =>
      projects.flatMap((project) =>
        (project.workItems || []).map((item) => ({
          ...item,
          projectId: item.projectId ?? project.id,
        })),
      ),
    [projects],
  )

  const quickAddOptions = [
    {
      icon: Building2,
      label: "Add Client",
      description: "Register a new client",
      onClick: () => {
        setCompanyDialogOpen(true)
        onOpenChange(false)
      },
    },
    {
      icon: FolderPlus,
      label: "Add Project",
      description: "Create a new project",
      onClick: () => {
        setProjectDialogOpen(true)
        onOpenChange(false)
      },
    },
    {
      icon: ListTodo,
      label: "Add Task",
      description: "Add a task to a project",
      onClick: handleWorkItemClick,
    },
    {
      icon: DollarSign,
      label: "Add Payment",
      description: "Register payment information",
      onClick: () => {
        setPaymentDialogOpen(true)
        onOpenChange(false)
      },
    },
  ]

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Quick Add</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-4">
            {quickAddOptions.map((option) => (
              <Button
                key={option.label}
                variant="outline"
                className="h-auto flex-col items-start gap-2 p-4 hover:bg-accent bg-transparent"
                onClick={option.onClick}
              >
                <div className="flex items-center gap-3 w-full">
                  <option.icon className="h-5 w-5 text-primary" />
                  <div className="flex-1 text-left">
                    <div className="font-semibold">{option.label}</div>
                    <div className="text-sm text-muted-foreground">{option.description}</div>
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Project Selector Dialog for Work Item */}
      <Dialog open={showProjectSelector} onOpenChange={setShowProjectSelector}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Select Project</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Select a project to add the task to</Label>
              <ProjectCombobox projects={projects} value={selectedProjectId} onValueChange={setSelectedProjectId} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowProjectSelector(false)}>
                Cancel
              </Button>
              <Button onClick={handleProjectSelected}>Next</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Individual Dialogs */}
      <CompanyFormDialog
        open={companyDialogOpen}
        onOpenChange={setCompanyDialogOpen}
        onSubmit={handleAddCompany}
        existingNames={companies.map((company) => company.name)}
      />

      <ProjectFormDialog
        open={projectDialogOpen}
        onOpenChange={setProjectDialogOpen}
        companies={companies.map((company) => ({ id: company.id, name: company.name }))}
        people={people.map((person) => ({ id: person.id, name: person.name, role: person.role }))}
        onSubmit={handleAddProject}
        onAddCompany={handleAddCompany}
      />

      {settings && (
        <WorkItemDialog
          open={workItemDialogOpen}
          onOpenChange={setWorkItemDialogOpen}
          people={people}
          settings={settings}
          existingWorkItems={workItemsAcrossProjects}
          onSubmit={handleAddWorkItem}
        />
      )}

      <PaymentDrawer open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen} projects={projects} mode="add" />
    </>
  )
}
