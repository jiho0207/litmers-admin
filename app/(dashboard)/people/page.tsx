"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { PeopleFilters } from "@/components/people/people-filters"
import { PeopleTable } from "@/components/people/people-table"
import { PersonDetailView } from "@/components/people/person-detail-view"
import { PersonFormDialog } from "@/components/people/person-form-dialog"
import { useStore } from "@/lib/hooks/use-store"
import type { Person, Project } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"

export default function PeoplePage() {
  const { people, projects, auditLogs, store, settings } = useStore()
  const { toast } = useToast()
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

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
  }, [people, filters])

  const handleRowClick = (person: Person) => {
    setSelectedPerson(person)
  }

  const handleCreate = (personData: Omit<Person, "id" | "createdAt" | "updatedAt">) => {
    const newPerson: Person = {
      ...personData,
      id: `person-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    store.addPerson(newPerson, "user")
    toast({
      title: "Registration Complete",
      description: "New workforce member has been registered.",
    })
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
