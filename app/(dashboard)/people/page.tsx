"use client"

import { useEffect, useMemo, useState } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PeopleFilters } from "@/components/people/people-filters"
import { PeopleTable } from "@/components/people/people-table"
import { PersonDetailView } from "@/components/people/person-detail-view"
import { PersonFormDialog } from "@/components/people/person-form-dialog"
import { ApprovalList } from "@/components/people/approval-list"
import { ApprovalDialog } from "@/components/people/approval-dialog"
import { usePeopleQuery, useCreatePerson, useUpdatePerson } from "@/lib/hooks/api/use-people"
import { useProjectsQuery, useUpdateProject } from "@/lib/hooks/api/use-projects"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { useStore } from "@/lib/hooks/use-store"
import { usePeopleManagementPermission } from "@/lib/hooks/use-permissions"
import type { Person, Project } from "@/lib/types"
import type { Database } from "@/lib/supabase/types.gen"
import { useToast } from "@/hooks/use-toast"

type ApprovalRow = Database["public"]["Tables"]["approvals"]["Row"]

export default function PeoplePage() {
  const { data: people = [], isLoading: peopleLoading } = usePeopleQuery()
  const { data: projects = [] } = useProjectsQuery()
  const { settings } = useSettings()
  const { auditLogs } = useStore() // TODO: Create useAuditLogsQuery hook
  const createPerson = useCreatePerson()
  const updatePerson = useUpdatePerson()
  const updateProject = useUpdateProject()
  const { toast } = useToast()
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<"people" | "approvals">("people")
  const permission = usePeopleManagementPermission()
  const [pendingCount, setPendingCount] = useState(0)
  const [approvalRefreshKey, setApprovalRefreshKey] = useState(0)
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false)
  const [approvalDialogState, setApprovalDialogState] = useState<{
    approval: ApprovalRow | null
    mode: "approve" | "reject" | null
  }>({ approval: null, mode: null })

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

  const handleCreate = async (personData: Omit<Person, "id" | "createdAt" | "updatedAt">) => {
    try {
      const newPerson: Person = {
        ...personData,
        id: crypto.randomUUID(),
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      await createPerson.mutateAsync(newPerson)
      toast({
        title: "Registration Complete",
        description: "New workforce member has been registered.",
      })
      setDialogOpen(false)
    } catch (error) {
      toast({
        title: "Registration Failed",
        description: error instanceof Error ? error.message : "Failed to register workforce member.",
        variant: "destructive",
      })
    }
  }

  const handleUpdate = async (personId: string, updates: Partial<Person>) => {
    try {
      await updatePerson.mutateAsync({ id: personId, updates })
      // Update the selected person to reflect changes
      const updatedPerson = people.find((p) => p.id === personId)
      if (updatedPerson) {
        setSelectedPerson(updatedPerson)
      }
      toast({
        title: "Update Complete",
        description: "Workforce member information has been updated.",
      })
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update workforce member.",
        variant: "destructive",
      })
    }
  }

  const handleUpdateProject = async (projectId: string, updates: Partial<Project>) => {
    try {
      await updateProject.mutateAsync({ id: projectId, updates })
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update project.",
        variant: "destructive",
      })
    }
  }

  const handleApprovalAction = (approval: ApprovalRow, action: "approve" | "reject") => {
    setApprovalDialogState({ approval, mode: action })
    setApprovalDialogOpen(true)
  }

  const showApprovalTab = permission.allowed && !permission.loading
  useEffect(() => {
    if (!showApprovalTab && activeTab === "approvals") {
      setActiveTab("people")
    }
  }, [showApprovalTab, activeTab])

  if (peopleLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading people...</p>
      </div>
    )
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

  const peopleContent = (
    <>
      <PeopleFilters filters={filters} onFilterChange={handleFilterChange} onClearFilters={handleClearFilters} />

      <PeopleTable people={filteredPeople} projects={projects} onRowClick={handleRowClick} />
    </>
  )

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

      {showApprovalTab ? (
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "people" | "approvals")}>
          <TabsList>
            <TabsTrigger value="people">인력 목록</TabsTrigger>
            <TabsTrigger value="approvals" className="gap-2">
              승인 대기
              {pendingCount > 0 && (
                <Badge variant="secondary" className="text-xs font-semibold">
                  {pendingCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="people" className="space-y-6 pt-4">
            {peopleContent}
          </TabsContent>
          <TabsContent value="approvals" className="pt-4">
            <ApprovalList
              onApprove={(approval) => handleApprovalAction(approval, "approve")}
              onReject={(approval) => handleApprovalAction(approval, "reject")}
              onPendingCountChange={setPendingCount}
              refreshKey={approvalRefreshKey}
            />
          </TabsContent>
        </Tabs>
      ) : (
        peopleContent
      )}

      <PersonFormDialog open={dialogOpen} onOpenChange={setDialogOpen} onSubmit={handleCreate} />
      <ApprovalDialog
        approval={approvalDialogState.approval}
        mode={approvalDialogState.mode}
        open={approvalDialogOpen}
        onOpenChange={(open) => {
          setApprovalDialogOpen(open)
          if (!open) {
            setApprovalDialogState({ approval: null, mode: null })
          }
        }}
        onCompleted={() => {
          setApprovalRefreshKey((key) => key + 1)
        }}
      />
    </div>
  )
}
