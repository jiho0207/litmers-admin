"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { PeopleFilters } from "@/components/people/people-filters"
import { PeopleTable } from "@/components/people/people-table"
import { PersonDetailView } from "@/components/people/person-detail-view"
import { PersonFormDialog } from "@/components/people/person-form-dialog"
import { useStore } from "@/lib/hooks/use-store"
import { usePeopleQuery, useCreatePersonMutation, useCreatePersonPermissionsMutation } from "@/lib/hooks/use-people"
import type { Person, Project } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"
import type { PersonPermissionsInput } from "@/lib/validation/people"
import type { PersonWithPermissions } from "@/lib/services/people"

// Convert PersonWithPermissions to Person type
const convertToPerson = (personWithPerms: PersonWithPermissions): Person => {
  return {
    id: personWithPerms.id,
    name: personWithPerms.name,
    role: personWithPerms.role,
    contractType: personWithPerms.contract_type,
    email: personWithPerms.email,
    secondaryEmail: personWithPerms.secondary_email,
    phone: personWithPerms.phone,
    annualSalary: personWithPerms.annual_salary ?? undefined,
    skillStacks: personWithPerms.skill_stacks,
    active: personWithPerms.active,
    permissions: personWithPerms.permissions ? {
      viewAllPersonalWork: personWithPerms.permissions.personalWorkAccess,
      accessProjectManagement: personWithPerms.permissions.projectMenuAccess,
      viewProjectCosts: personWithPerms.permissions.projectCostAccess,
      accessCompanyManagement: personWithPerms.permissions.clientMenuAccess,
      accessPeopleManagement: personWithPerms.permissions.workforceMenuAccess,
      accessAdminDashboard: personWithPerms.permissions.managerDashboardAccess,
      accessSettings: personWithPerms.permissions.settingsMenuAccess,
    } : undefined,
    createdAt: new Date(personWithPerms.created_at),
    updatedAt: new Date(personWithPerms.updated_at),
  }
}

export default function PeoplePage() {
  const { projects, auditLogs, store, settings } = useStore()
  const { toast } = useToast()
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  
  // Fetch people from API
  const { data: peopleResponse, isLoading: isLoadingPeople } = usePeopleQuery()
  const peopleWithPerms = peopleResponse?.data ?? []
  const people = peopleWithPerms.map(convertToPerson)
  
  const createPersonMutation = useCreatePersonMutation()
  const createPermissionsMutation = useCreatePersonPermissionsMutation()

  const [filters, setFilters] = useState({
    search: "",
    role: "all",
    contractType: "all",
    active: "all",
  })

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  const handleClearFilters = () => {
    setFilters({
      search: "",
      role: "all",
      contractType: "all",
      active: "all",
    })
  }

  const filteredPeople = useMemo(() => {
    if (isLoadingPeople) return []
    
    return people.filter((person) => {
      if (filters.search && !person.name.toLowerCase().includes(filters.search.toLowerCase())) {
        return false
      }
      if (filters.role !== "all" && person.role !== filters.role) {
        return false
      }
      if (filters.contractType !== "all" && person.contractType !== filters.contractType) {
        return false
      }
      if (filters.active !== "all" && person.active.toString() !== filters.active) {
        return false
      }
      return true
    })
  }, [people, filters, isLoadingPeople])

  const handleRowClick = (person: Person) => {
    setSelectedPerson(person)
  }

  const handleCreate = async (personData: Omit<Person, "id" | "createdAt" | "updatedAt">) => {
    try {
      // Create person via API
      const createdPerson = await createPersonMutation.mutateAsync({
        name: personData.name,
        email: personData.email ?? '',
        role: personData.role,
        contractType: personData.contractType,
        annualSalary: personData.annualSalary,
        skillStacks: personData.skillStacks,
        active: personData.active,
      })

      // Create permissions if provided
      if (personData.permissions) {
        const permissionsInput: PersonPermissionsInput = {
          personalWorkAccess: personData.permissions.viewAllPersonalWork,
          projectMenuAccess: personData.permissions.accessProjectManagement,
          projectCostAccess: personData.permissions.viewProjectCosts,
          clientMenuAccess: personData.permissions.accessCompanyManagement,
          workforceMenuAccess: personData.permissions.accessPeopleManagement,
          managerDashboardAccess: personData.permissions.accessAdminDashboard,
          settingsMenuAccess: personData.permissions.accessSettings,
        }

        await createPermissionsMutation.mutateAsync({
          personId: createdPerson.id,
          input: permissionsInput,
        })
      }

      toast({
        title: "등록 완료",
        description: "새로운 인력이 등록되었습니다.",
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : "인력 등록 중 오류가 발생했습니다."
      toast({
        title: "등록 실패",
        description: message,
        variant: "destructive",
      })
      throw error
    }
  }

  const handleUpdate = (personId: string, updates: Partial<Person>) => {
    store.updatePerson(personId, updates, "user")
    // Update the selected person to reflect changes
    const updatedPerson = people.find((p) => p.id === personId)
    if (updatedPerson) {
      setSelectedPerson(updatedPerson)
    }
  }

  const handleUpdateProject = (projectId: string, updates: Partial<Project>) => {
    store.updateProject(projectId, updates, "user")
  }

  if (selectedPerson) {
    return (
      <PersonDetailView
        person={selectedPerson}
        projects={projects}
        settings={settings}
        auditLogs={auditLogs}
        onUpdate={handleUpdate}
        onUpdateProject={handleUpdateProject}
        onBack={() => setSelectedPerson(null)}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Workforce Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Total {filteredPeople.length} members</p>
        </div>
        <Button className="gap-2" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Member
        </Button>
      </div>

      <PeopleFilters filters={filters} onFilterChange={handleFilterChange} onClearFilters={handleClearFilters} />

      <PeopleTable people={filteredPeople} projects={projects} onRowClick={handleRowClick} />

      <PersonFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSubmit={handleCreate} />
    </div>
  )
}
