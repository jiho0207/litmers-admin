"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Trash2, Star, ArrowLeft, Edit2, Save, X } from "lucide-react"
import { ProjectFormDialog, type ProjectFormValues } from "@/components/projects/project-form-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { Company, Contact, Contract } from "@/lib/types"
import { formatDateTime } from "@/lib/utils/format"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { dataStore } from "@/lib/store"
import { useStore } from "@/lib/hooks/use-store"
import { useMemo } from "react"
import type { Project, Person, PersonRole } from "@/lib/types"

interface CompanyDetailViewProps {
  company: Company
  contracts: Contract[]
  auditLogs: Array<{
    id: string
    at: Date
    actor: string
    message: string
  }>
  onUpdate: (companyId: string, updates: Partial<Company>) => Promise<Company | void>
  onDelete: (companyId: string) => void
  onBack: () => void
}

export function CompanyDetailView({
  company: initialCompany,
  contracts,
  auditLogs,
  onUpdate,
  onDelete,
  onBack,
}: CompanyDetailViewProps) {
  const { toast } = useToast()
  const router = useRouter()
  const [companies, setCompanies] = useState(dataStore.companies)
  const [people, setPeople] = useState(dataStore.people)
  const [settings, setSettings] = useState(dataStore.settings)
  const [company, setCompany] = useState<Company>(initialCompany)
  const [isEditingCompany, setIsEditingCompany] = useState(false)
  const [editedCompany, setEditedCompany] = useState({
    name: initialCompany.name,
    businessRegistrationNumber: initialCompany.businessRegistrationNumber || "",
    address: initialCompany.address || "",
    website: initialCompany.website || "",
    notes: initialCompany.notes || "",
  })
  const [newContact, setNewContact] = useState<Partial<Contact>>({
    name: "",
    role: "",
    notes: "",
  })
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [showProjectDialog, setShowProjectDialog] = useState(false)
  const [editingContactId, setEditingContactId] = useState<string | null>(null)
  const [editedContact, setEditedContact] = useState<Contact | null>(null)

  const companyContracts = contracts.filter((c) => c.companyId === company.id)
  const { projects, people: storePeople } = useStore()
  
  // Filter projects by company ID
  const companyProjects = useMemo(() => {
    return projects.filter((p) => p.companyId === company.id)
  }, [projects, company.id])
  
  // Calculate profitability helper functions (same as Status Board > Projects)
  const getProfitabilityColor = (profitability: number) => {
    if (profitability >= 70) return "text-emerald-600 font-semibold"
    if (profitability >= 50) return "text-emerald-500 font-semibold"
    if (profitability >= 30) return "text-amber-500 font-semibold"
    if (profitability >= 10) return "text-orange-500 font-semibold"
    return "text-red-500 font-semibold"
  }

  const getProfitabilityBgColor = (profitability: number) => {
    if (profitability >= 70) return "bg-emerald-50 border-emerald-200"
    if (profitability >= 50) return "bg-emerald-50/50 border-emerald-200/50"
    if (profitability >= 30) return "bg-amber-50 border-amber-200"
    if (profitability >= 10) return "bg-orange-50 border-orange-200"
    return "bg-red-50 border-red-200"
  }

  const availabilityColor = (value: number) => {
    if (value >= 70) return "text-emerald-600"
    if (value >= 50) return "text-emerald-500"
    if (value >= 30) return "text-amber-500"
    if (value >= 10) return "text-orange-500"
    return "text-red-500"
  }

  // Calculate project resources (same logic as Status Board > Projects)
  const projectResources = useMemo(() => {
    return companyProjects.map((project) => {
      const assignedPeople = new Set<string>()
      const roleCounts: Record<PersonRole, number> = {
        PM: 0,
        Designer: 0,
        Dev: 0,
        "No-code": 0,
        QA: 0,
        Sales: 0,
      }
      let totalWorkHours = 0
      let totalWorkload = 0
      let peopleCount = 0
      let totalEstimatedCost = 0

      project.workItems?.forEach((workItem) => {
        if (workItem.assigneeId) {
          assignedPeople.add(workItem.assigneeId)
          const person = storePeople.find((p) => p.id === workItem.assigneeId)
          if (person) {
            roleCounts[person.role] = (roleCounts[person.role] || 0) + 1
            totalWorkHours += workItem.estimatedWorkHours || 0
            totalWorkload += workItem.workloadPct || 0
            peopleCount++
          }
        }
        totalEstimatedCost += workItem.estimatedCost || 0
      })

      const avgWorkload = peopleCount > 0 ? totalWorkload / peopleCount : 0
      const roleDistribution = Object.entries(roleCounts)
        .filter(([_, count]) => count > 0)
        .map(([role, count]) => `${role} ${count}`)
        .join(", ")

      // Calculate profitability: 100 * (1 - (예상 비용 / 전체 계약 금액))
      const contractAmount = project.amount || 0
      const profitability = contractAmount > 0 ? 100 * (1 - totalEstimatedCost / contractAmount) : 0

      return {
        project,
        assignedPeople: Array.from(assignedPeople).map((id) => storePeople.find((p) => p.id === id)).filter((p): p is Person => p !== undefined),
        roleDistribution,
        totalWorkHours,
        avgWorkload,
        peopleCount,
        profitability,
      }
    })
  }, [companyProjects, storePeople])

  const applyUpdatedCompany = useCallback((next?: Company | void) => {
    if (!next) return
    setCompany(next)
    setEditedCompany({
      name: next.name,
      businessRegistrationNumber: next.businessRegistrationNumber || "",
      address: next.address || "",
      website: next.website || "",
      notes: next.notes || "",
    })
  }, [])

  const handleSaveCompanyInfo = async () => {
    try {
      const updated = await onUpdate(company.id, {
        name: editedCompany.name,
        businessRegistrationNumber: editedCompany.businessRegistrationNumber || undefined,
        address: editedCompany.address || undefined,
        website: editedCompany.website || undefined,
        notes: editedCompany.notes || undefined,
      })
      applyUpdatedCompany(updated)
      setIsEditingCompany(false)
      toast({
        title: "저장 완료",
        description: "회사 정보가 업데이트되었습니다.",
      })
    } catch (error) {
      toast({
        title: "업데이트 실패",
        description: error instanceof Error ? error.message : "회사 정보를 업데이트하지 못했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleCancelEdit = () => {
    setEditedCompany({
      name: company.name,
      businessRegistrationNumber: company.businessRegistrationNumber || "",
      address: company.address || "",
      website: company.website || "",
      notes: company.notes || "",
    })
    setIsEditingCompany(false)
  }

  const handleAddContact = async () => {
    if (!newContact.name) {
      toast({
        title: "입력 오류",
        description: "담당자 이름을 입력해주세요.",
        variant: "destructive",
      })
      return
    }

    const contact: Contact = {
      id: crypto.randomUUID(),
      name: newContact.name,
      email: newContact.email || undefined,
      phone: newContact.phone || undefined,
      role: newContact.role || undefined,
      notes: newContact.notes || undefined,
      isPrimary: company.contacts.length === 0,
    }

    try {
      const updated = await onUpdate(company.id, { contacts: [...company.contacts, contact] })
      applyUpdatedCompany(updated)
      setNewContact({ name: "", role: "", notes: "" })
      toast({
        title: "추가 완료",
        description: "담당자가 추가되었습니다.",
      })
    } catch (error) {
      toast({
        title: "추가 실패",
        description: error instanceof Error ? error.message : "담당자를 추가하지 못했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteContact = async (contactId: string) => {
    const updatedContacts = company.contacts.filter((c) => c.id !== contactId)
    try {
      const updated = await onUpdate(company.id, { contacts: updatedContacts })
      applyUpdatedCompany(updated)
      toast({
        title: "삭제 완료",
        description: "담당자가 삭제되었습니다.",
      })
    } catch (error) {
      toast({
        title: "삭제 실패",
        description: error instanceof Error ? error.message : "담당자를 삭제하지 못했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleTogglePrimary = async (contactId: string) => {
    const updatedContacts = company.contacts.map((c) => ({
      ...c,
      isPrimary: c.id === contactId,
    }))
    try {
      const updated = await onUpdate(company.id, { contacts: updatedContacts })
      applyUpdatedCompany(updated)
      toast({
        title: "변경 완료",
        description: "주 담당자가 변경되었습니다.",
      })
    } catch (error) {
      toast({
        title: "변경 실패",
        description: error instanceof Error ? error.message : "주 담당자를 변경하지 못했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleStartEditContact = (contact: Contact) => {
    setEditingContactId(contact.id)
    setEditedContact({ ...contact })
  }

  const handleSaveContact = async () => {
    if (!editedContact) return

    const updatedContacts = company.contacts.map((c) => (c.id === editedContact.id ? editedContact : c))
    try {
      const updated = await onUpdate(company.id, { contacts: updatedContacts })
      applyUpdatedCompany(updated)
      setEditingContactId(null)
      setEditedContact(null)
      toast({
        title: "저장 완료",
        description: "담당자 정보가 업데이트되었습니다.",
      })
    } catch (error) {
      toast({
        title: "저장 실패",
        description: error instanceof Error ? error.message : "담당자 정보를 저장하지 못했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleCancelEditContact = () => {
    setEditingContactId(null)
    setEditedContact(null)
  }

  const handleDeleteCompany = () => {
    onDelete(company.id)
    toast({
      title: "삭제 완료",
      description: "회사가 삭제되었습니다.",
    })
    onBack()
  }

  const companyLogs = auditLogs.filter((log) => log.message.includes(company.id))

  useEffect(() => {
    applyUpdatedCompany(initialCompany)
  }, [initialCompany, applyUpdatedCompany])

  useEffect(() => {
    const unsubscribe = dataStore.subscribe(() => {
      setCompanies(dataStore.companies)
      setPeople(dataStore.people)
      setSettings(dataStore.settings)
    })
    return unsubscribe
  }, [])

  const handleProjectSubmit = async (projectData: ProjectFormValues) => {
    try {
      const newProject: Project = {
        id: crypto.randomUUID(),
        name: projectData.projectName,
        contractIds: [],
        status: "계획",
        salesOwnerId: "",
        pmOwnerId: projectData.pmOwnerId,
        companyId: projectData.companyId || company.id,
        projectTypes: [],
        notes: projectData.notes,
        workItems: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      await dataStore.addProject(newProject)
      toast({
        title: "프로젝트 추가 완료",
        description: "새 프로젝트가 추가되었습니다.",
      })
    } catch (error) {
      toast({
        title: "프로젝트 추가 실패",
        description: error instanceof Error ? error.message : "프로젝트를 추가하지 못했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleAddCompany = (companyData: Omit<Company, "id" | "createdAt" | "updatedAt">) => {
    return dataStore.addCompany(companyData)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold text-foreground">{company.name}</h1>
            <p className="text-sm text-muted-foreground mt-1">회사 상세 정보</p>
          </div>
        </div>
        <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)} className="gap-2">
          <Trash2 className="h-4 w-4" />
          회사 삭제
        </Button>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">개요</TabsTrigger>
          <TabsTrigger value="contacts">담당자</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="logs">로그</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4 mt-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">기본 정보</h3>
            {!isEditingCompany ? (
              <Button variant="outline" size="sm" onClick={() => setIsEditingCompany(true)} className="gap-2">
                <Edit2 className="h-4 w-4" />
                수정
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleCancelEdit} className="gap-2 bg-transparent">
                  <X className="h-4 w-4" />
                  취소
                </Button>
                <Button size="sm" onClick={handleSaveCompanyInfo} className="gap-2">
                  <Save className="h-4 w-4" />
                  저장
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label>회사명</Label>
                {isEditingCompany ? (
                  <Input
                    value={editedCompany.name}
                    onChange={(e) => setEditedCompany({ ...editedCompany, name: e.target.value })}
                  />
                ) : (
                  <div className="text-lg font-semibold">{company.name}</div>
                )}
              </div>

              <div className="space-y-2">
                <Label>사업자번호</Label>
                {isEditingCompany ? (
                  <Input
                    value={editedCompany.businessRegistrationNumber}
                    onChange={(e) =>
                      setEditedCompany({ ...editedCompany, businessRegistrationNumber: e.target.value })
                    }
                    placeholder="000-00-00000"
                  />
                ) : (
                  <div className="text-sm">{company.businessRegistrationNumber || "-"}</div>
                )}
              </div>

              <div className="space-y-2">
                <Label>주소</Label>
                {isEditingCompany ? (
                  <Input
                    value={editedCompany.address}
                    onChange={(e) => setEditedCompany({ ...editedCompany, address: e.target.value })}
                    placeholder="주소 입력"
                  />
                ) : (
                  <div className="text-sm">{company.address || "-"}</div>
                )}
              </div>

              <div className="space-y-2">
                <Label>웹사이트</Label>
                {isEditingCompany ? (
                  <Input
                    value={editedCompany.website}
                    onChange={(e) => setEditedCompany({ ...editedCompany, website: e.target.value })}
                    placeholder="https://example.com"
                  />
                ) : (
                  <div className="text-sm">
                    {company.website ? (
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {company.website}
                      </a>
                    ) : (
                      "-"
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label>특이사항</Label>
              {isEditingCompany ? (
                <Textarea
                  value={editedCompany.notes}
                  onChange={(e) => setEditedCompany({ ...editedCompany, notes: e.target.value })}
                  placeholder="메모 입력"
                  rows={4}
                />
              ) : (
                <div className="text-sm text-muted-foreground whitespace-pre-wrap">{company.notes || "-"}</div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="contacts" className="space-y-4 mt-6">
          <h3 className="text-sm font-medium">담당자 목록</h3>

          <div className="space-y-3">
            {company.contacts.map((contact) => (
              <div key={contact.id} className="rounded-lg border border-border p-4 space-y-2">
                {editingContactId === contact.id && editedContact ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">담당자 수정</h4>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleCancelEditContact}
                          className="gap-2 bg-transparent"
                        >
                          <X className="h-4 w-4" />
                          취소
                        </Button>
                        <Button size="sm" onClick={handleSaveContact} className="gap-2">
                          <Save className="h-4 w-4" />
                          저장
                        </Button>
                      </div>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <Input
                        placeholder="이름"
                        value={editedContact.name}
                        onChange={(e) => setEditedContact({ ...editedContact, name: e.target.value })}
                      />
                      <Input
                        placeholder="역할 (예: 매니저, 디렉터)"
                        value={editedContact.role || ""}
                        onChange={(e) => setEditedContact({ ...editedContact, role: e.target.value })}
                      />
                      <Input
                        placeholder="이메일"
                        type="email"
                        value={editedContact.email || ""}
                        onChange={(e) => setEditedContact({ ...editedContact, email: e.target.value })}
                      />
                      <Input
                        placeholder="전화번호"
                        value={editedContact.phone || ""}
                        onChange={(e) => setEditedContact({ ...editedContact, phone: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>메모</Label>
                      <Textarea
                        placeholder="담당자에 대한 추가 정보나 메모를 입력하세요..."
                        value={editedContact.notes || ""}
                        onChange={(e) => setEditedContact({ ...editedContact, notes: e.target.value })}
                        rows={4}
                        className="resize-none"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{contact.name}</h4>
                        {contact.isPrimary && (
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                            <Star className="h-3 w-3 mr-1" />주 담당자
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStartEditContact(contact)}
                          className="gap-2"
                        >
                          <Edit2 className="h-4 w-4" />
                          수정
                        </Button>
                        {!contact.isPrimary && (
                          <Button variant="ghost" size="sm" onClick={() => handleTogglePrimary(contact.id)}>
                            주 담당자로 설정
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteContact(contact.id)}
                          className="h-8 w-8"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid gap-2 text-sm">
                      {contact.role && (
                        <div>
                          <span className="text-muted-foreground">역할:</span> {contact.role}
                        </div>
                      )}
                      {contact.email && (
                        <div>
                          <span className="text-muted-foreground">이메일:</span> {contact.email}
                        </div>
                      )}
                      {contact.phone && (
                        <div>
                          <span className="text-muted-foreground">전화:</span> {contact.phone}
                        </div>
                      )}
                      {contact.notes && (
                        <div className="mt-2 pt-2 border-t border-border">
                          <span className="text-muted-foreground text-xs block mb-1">메모:</span>
                          <p className="text-sm whitespace-pre-wrap text-foreground">{contact.notes}</p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-border p-4 space-y-3">
            <h4 className="font-medium">새 담당자 추가</h4>
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="이름 *"
                value={newContact.name || ""}
                onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
              />
              <Input
                placeholder="역할 (예: 매니저, 디렉터)"
                value={newContact.role || ""}
                onChange={(e) => setNewContact({ ...newContact, role: e.target.value })}
              />
              <Input
                placeholder="이메일"
                type="email"
                value={newContact.email || ""}
                onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
              />
              <Input
                placeholder="전화번호"
                value={newContact.phone || ""}
                onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>메모</Label>
              <Textarea
                placeholder="담당자에 대한 추가 정보나 메모를 입력하세요..."
                value={newContact.notes || ""}
                onChange={(e) => setNewContact({ ...newContact, notes: e.target.value })}
                rows={4}
                className="resize-none"
              />
            </div>
            <Button onClick={handleAddContact} className="gap-2">
              <Plus className="h-4 w-4" />
              담당자 추가
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="projects" className="space-y-4 mt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Projects ({companyProjects.length})</h3>
              <Button onClick={() => setShowProjectDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                프로젝트 추가하기
              </Button>
            </div>
            {companyProjects.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-sm text-muted-foreground">No projects for this company yet.</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {projectResources.map(({ project, assignedPeople, roleDistribution, totalWorkHours, avgWorkload, peopleCount, profitability }) => {
                  const salesOwner = storePeople.find((p) => p.id === project.salesOwnerId)
                  const pmOwner = project.pmOwnerId ? storePeople.find((p) => p.id === project.pmOwnerId) : null

                  return (
                    <Card key={project.id} className={`p-4 border-2 ${getProfitabilityBgColor(profitability)}`}>
              <div className="space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-semibold text-base">{project.name}</div>
                            {project.companyId && (
                              <div className="text-sm text-muted-foreground">Company ID: {project.companyId}</div>
                            )}
                            <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                              {salesOwner && (
                                <div>
                                  <span className="font-medium">Sales: </span>
                                  <span>{salesOwner.name}</span>
                                </div>
                              )}
                              {pmOwner && (
                                <div>
                                  <span className="font-medium">PM: </span>
                                  <span>{pmOwner.name}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <Badge variant={project.status === "진행" ? "default" : "outline"}>{project.status}</Badge>
                        </div>
                        <div className="space-y-2 text-sm">
                          <div className={`p-2 rounded-md border ${getProfitabilityBgColor(profitability)}`}>
                      <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">Expected Profitability: </span>
                              <span className={getProfitabilityColor(profitability)}>
                                {profitability.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Assigned: </span>
                            <span className="font-semibold">{peopleCount} people</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Roles: </span>
                            <span>{roleDistribution || "None"}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Work Hours: </span>
                            <span>{totalWorkHours.toFixed(1)}h</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Avg Workload: </span>
                            <span className={availabilityColor(100 - avgWorkload)}>{avgWorkload.toFixed(1)}%</span>
                          </div>
                        </div>
                        {assignedPeople.length > 0 && (
                          <div className="flex items-center gap-2 pt-2 border-t">
                            <div className="flex -space-x-2">
                              {assignedPeople.slice(0, 5).map((person) => (
                                <div
                                  key={person.id}
                                  className="w-8 h-8 rounded-full bg-primary/10 border-2 border-background flex items-center justify-center text-xs font-semibold"
                                  title={person.name}
                                >
                                  {person.name.charAt(0)}
                                </div>
                              ))}
                            </div>
                            {assignedPeople.length > 5 && (
                              <span className="text-xs text-muted-foreground">+{assignedPeople.length - 5}</span>
                            )}
                      </div>
                        )}
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4 mt-6">
          <h3 className="text-sm font-medium">변경 이력</h3>
          <div className="space-y-3">
            {companyLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground">변경 이력이 없습니다.</p>
            ) : (
              companyLogs.map((log) => (
                <div key={log.id} className="border-b border-border pb-3 last:border-0">
                  <p className="text-sm text-foreground">{log.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {log.actor} · {formatDateTime(log.at)}
                  </p>
                </div>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>회사를 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              이 작업은 되돌릴 수 없습니다. 회사와 관련된 모든 정보가 삭제됩니다.
              <br />
              <br />
              <strong>{company.name}</strong>을(를) 정말 삭제하시겠습니까?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteCompany}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ProjectFormDialog
        open={showProjectDialog}
        onOpenChange={setShowProjectDialog}
        companies={companies.map((c) => ({ id: c.id, name: c.name }))}
        people={people.map((p) => ({ id: p.id, name: p.name, role: p.role }))}
        onSubmit={handleProjectSubmit}
        onAddCompany={handleAddCompany}
      />
    </div>
  )
}
