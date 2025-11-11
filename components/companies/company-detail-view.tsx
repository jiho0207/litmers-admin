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
import { ProjectFormDialog } from "@/components/projects/project-form-dialog"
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

  const handleProjectSubmit = (contractData: Omit<Contract, "id" | "createdAt" | "updatedAt">) => {
    dataStore.addContract(contractData)
    toast({
      title: "프로젝트 추가 완료",
      description: "새 프로젝트가 추가되었습니다.",
    })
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
          <TabsTrigger value="contracts">계약</TabsTrigger>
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

        <TabsContent value="contracts" className="space-y-4 mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>계약 목록</CardTitle>
              <Button onClick={() => setShowProjectDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                프로젝트 추가하기
              </Button>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">관련 계약 ({companyContracts.length}개)</h3>
              </div>
              <div className="space-y-3">
                {companyContracts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">관련 계약이 없습니다.</p>
                ) : (
                  companyContracts.map((contract) => (
                    <div key={contract.id} className="rounded-lg border border-border p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <h4
                          className="font-medium hover:underline cursor-pointer text-primary"
                          onClick={() => router.push(`/projects?projectId=${contract.projectId}`)}
                        >
                          {contract.projectName}
                        </h4>
                        <Badge variant="outline">{contract.contractType}</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(contract.startDate).toLocaleDateString()} ~{" "}
                        {new Date(contract.expectedEndDate).toLocaleDateString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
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
        settings={settings}
        onSubmit={handleProjectSubmit}
        onAddCompany={handleAddCompany}
      />
    </div>
  )
}
