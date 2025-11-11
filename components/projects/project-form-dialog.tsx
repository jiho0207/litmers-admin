"use client"

import type React from "react"
import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import type { Contract, Milestone, Company } from "@/lib/types"
import { Plus, Trash2 } from "lucide-react"
import { CompanyFormDialog, type CompanyFormValues } from "@/components/companies/company-form-dialog"

interface ProjectFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  companies: Array<{ id: string; name: string }>
  people: Array<{ id: string; name: string; role: string }>
  settings: { projectTypes: string[]; devModes: string[]; tags: string[] }
  onSubmit: (contractData: Omit<Contract, "id" | "createdAt" | "updatedAt">) => void
  onAddCompany: (company: Omit<Company, "id" | "createdAt" | "updatedAt">) => Company
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  companies,
  people,
  settings,
  onSubmit,
  onAddCompany,
}: ProjectFormDialogProps) {
  const { toast } = useToast()
  const [companyDialogOpen, setCompanyDialogOpen] = useState(false)
  const [localCompanies, setLocalCompanies] = useState(companies || [])

  const [formData, setFormData] = useState({
    projectName: "",
    companyId: "",
    salesOwnerId: "",
    pmOwnerId: "",
    contractType: "턴키" as "구독제" | "턴키" | "유지보수" | "POC",
    startDate: "",
    expectedEndDate: "",
    notes: "",
    projectTypes: [] as string[],
    devModes: [] as string[],
  })

  const [milestones, setMilestones] = useState<Omit<Milestone, "id">[]>([
    { kind: "선금", amount: 0, dueDate: new Date(), paid: false },
  ])

  useEffect(() => {
    if (companies && companies.length !== localCompanies.length) {
      setLocalCompanies(companies)
    }
  }, [companies, localCompanies.length])

  const handleCompanyCreate = (values: CompanyFormValues) => {
    const companyPayload: Omit<Company, "id" | "createdAt" | "updatedAt"> = {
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
    }

    const newCompany = onAddCompany(companyPayload)
    setLocalCompanies([...localCompanies, { id: newCompany.id, name: newCompany.name }])
    setFormData({ ...formData, companyId: newCompany.id })
    toast({
      title: "회사 추가 완료",
      description: `${newCompany.name}이(가) 추가되었습니다.`,
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.projectName || !formData.companyId || !formData.salesOwnerId || !formData.pmOwnerId) {
      toast({
        title: "입력 오류",
        description: "필수 항목을 모두 입력해주세요.",
        variant: "destructive",
      })
      return
    }

    const milestonesWithIds: Milestone[] = milestones.map((m, i) => ({
      ...m,
      id: `milestone-${Date.now()}-${i}`,
    }))

    onSubmit({
      projectName: formData.projectName,
      companyId: formData.companyId,
      salesOwnerId: formData.salesOwnerId,
      pmOwnerId: formData.pmOwnerId,
      contractType: formData.contractType,
      startDate: formData.startDate ? new Date(formData.startDate) : undefined,
      expectedEndDate: formData.expectedEndDate ? new Date(formData.expectedEndDate) : undefined,
      notes: formData.notes,
      projectTypes: formData.projectTypes,
      devModes: formData.devModes,
      milestones: milestonesWithIds,
    })

    setFormData({
      projectName: "",
      companyId: "",
      salesOwnerId: "",
      pmOwnerId: "",
      contractType: "턴키",
      startDate: "",
      expectedEndDate: "",
      notes: "",
      projectTypes: [],
      devModes: [],
    })
    setMilestones([{ kind: "선금", amount: 0, dueDate: new Date(), paid: false }])
    onOpenChange(false)
  }

  const addMilestone = () => {
    setMilestones([...milestones, { kind: "중도금", amount: 0, dueDate: new Date(), paid: false }])
  }

  const removeMilestone = (index: number) => {
    setMilestones(milestones.filter((_, i) => i !== index))
  }

  const updateMilestone = (index: number, field: keyof Omit<Milestone, "id">, value: any) => {
    const updated = [...milestones]
    updated[index] = { ...updated[index], [field]: value }
    setMilestones(updated)
  }

  const toggleProjectType = (type: string) => {
    setFormData({
      ...formData,
      projectTypes: formData.projectTypes.includes(type)
        ? formData.projectTypes.filter((t) => t !== type)
        : [...formData.projectTypes, type],
    })
  }

  const toggleDevMode = (mode: string) => {
    setFormData({
      ...formData,
      devModes: formData.devModes.includes(mode)
        ? formData.devModes.filter((m) => m !== mode)
        : [...formData.devModes, mode],
    })
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>신규 프로젝트 등록</DialogTitle>
            <DialogDescription>프로젝트 및 계약 정보를 입력하세요.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">프로젝트 기본 정보</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="projectName">프로젝트명 *</Label>
                  <Input
                    id="projectName"
                    value={formData.projectName}
                    onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
                    placeholder="프로젝트명 입력"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="companyId">회사 *</Label>
                  <div className="flex gap-2">
                    <Select
                      value={formData.companyId}
                      onValueChange={(value) => setFormData({ ...formData, companyId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="회사 선택" />
                      </SelectTrigger>
                      <SelectContent>
                        {localCompanies.map((company) => (
                          <SelectItem key={company.id} value={company.id}>
                            {company.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setCompanyDialogOpen(true)}
                      title="회사 추가"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contractType">계약 유형 *</Label>
                  <Select
                    value={formData.contractType}
                    onValueChange={(value: any) => setFormData({ ...formData, contractType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="구독제">구독제</SelectItem>
                      <SelectItem value="턴키">턴키</SelectItem>
                      <SelectItem value="유지보수">유지보수</SelectItem>
                      <SelectItem value="POC">POC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="salesOwnerId">세일즈 담당 *</Label>
                  <Select
                    value={formData.salesOwnerId}
                    onValueChange={(value) => setFormData({ ...formData, salesOwnerId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="담당자 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {people
                        .filter((p) => p.role === "Sales")
                        .map((person) => (
                          <SelectItem key={person.id} value={person.id}>
                            {person.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pmOwnerId">PM 담당 *</Label>
                  <Select
                    value={formData.pmOwnerId}
                    onValueChange={(value) => setFormData({ ...formData, pmOwnerId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="담당자 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {people
                        .filter((p) => p.role === "PM")
                        .map((person) => (
                          <SelectItem key={person.id} value={person.id}>
                            {person.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="startDate">시작일</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expectedEndDate">종료예정일</Label>
                  <Input
                    id="expectedEndDate"
                    type="date"
                    value={formData.expectedEndDate}
                    onChange={(e) => setFormData({ ...formData, expectedEndDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>프로젝트 유형</Label>
                <div className="flex flex-wrap gap-3">
                  {settings?.projectTypes?.map((type) => (
                    <div key={type} className="flex items-center gap-2">
                      <Checkbox
                        id={`type-${type}`}
                        checked={formData.projectTypes.includes(type)}
                        onCheckedChange={() => toggleProjectType(type)}
                      />
                      <Label htmlFor={`type-${type}`} className="cursor-pointer">
                        {type}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>개발 방식</Label>
                <div className="flex flex-wrap gap-3">
                  {settings?.devModes?.map((mode) => (
                    <div key={mode} className="flex items-center gap-2">
                      <Checkbox
                        id={`mode-${mode}`}
                        checked={formData.devModes.includes(mode)}
                        onCheckedChange={() => toggleDevMode(mode)}
                      />
                      <Label htmlFor={`mode-${mode}`} className="cursor-pointer">
                        {mode}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">특이사항</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  placeholder="특이사항 입력"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">마일스톤 (계약금액)</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addMilestone}
                  className="gap-2 bg-transparent"
                >
                  <Plus className="h-4 w-4" />
                  추가
                </Button>
              </div>
              <div className="space-y-2">
                {milestones.map((milestone, index) => (
                  <div key={index} className="flex gap-2 items-end">
                    <div className="flex-1 grid grid-cols-3 gap-2">
                      <Select value={milestone.kind} onValueChange={(value) => updateMilestone(index, "kind", value)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="선금">선금</SelectItem>
                          <SelectItem value="중도금">중도금</SelectItem>
                          <SelectItem value="잔금">잔금</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        placeholder="금액"
                        value={milestone.amount}
                        onChange={(e) => updateMilestone(index, "amount", Number(e.target.value) || 0)}
                      />
                      <Input
                        type="date"
                        value={
                          milestone.dueDate instanceof Date
                            ? milestone.dueDate.toISOString().split("T")[0]
                            : milestone.dueDate
                        }
                        onChange={(e) => updateMilestone(index, "dueDate", new Date(e.target.value))}
                      />
                    </div>
                    {milestones.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeMilestone(index)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                취소
              </Button>
              <Button type="submit">등록</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <CompanyFormDialog
        open={companyDialogOpen}
        onOpenChange={setCompanyDialogOpen}
        onSubmit={handleCompanyCreate}
        existingNames={localCompanies.map((company) => company.name)}
      />
    </>
  )
}
