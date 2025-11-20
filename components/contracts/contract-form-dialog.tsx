"use client"

import type React from "react"
import { useEffect, useState } from "react"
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
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Plus, Trash2 } from "lucide-react"
import { format } from "date-fns"
import { ko } from "date-fns/locale"

import { useToast } from "@/hooks/use-toast"
import type { Contract, Milestone } from "@/lib/types"
import { ProjectCombobox } from "@/components/ui/project-combobox"
import { CompanyCombobox } from "@/components/ui/company-combobox"
import { PersonCombobox, type PersonOption } from "@/components/ui/person-combobox"

interface ContractFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contract?: Contract
  preselectedCompanyId?: string
  preselectedProjectId?: string // Pre-fill project ID when creating from project detail view
  people?: PersonOption[]
  onSubmit?: (contractData: Omit<Contract, "id" | "createdAt" | "updatedAt">) => void
}

export function ContractFormDialog({ open, onOpenChange, contract, preselectedCompanyId, preselectedProjectId, people = [], onSubmit }: ContractFormDialogProps) {
  const { toast } = useToast()
  const [formData, setFormData] = useState({
    projectId: contract?.projectId || preselectedProjectId || "",
    projectName: contract?.projectName || "",
    companyId: preselectedCompanyId || contract?.companyId || "",
    category: contract?.category || "",
    contractType: contract?.contractType || ("구독제" as "구독제" | "턴키" | "유지보수" | "POC"),
    amount: contract?.amount || "",
    depositDate: contract?.depositDate ? format(new Date(contract.depositDate), "yyyy-MM-dd", { locale: ko }) : "",
    startDate: contract?.startDate ? format(new Date(contract.startDate), "yyyy-MM-dd", { locale: ko }) : "",
    expectedEndDate: contract?.expectedEndDate ? format(new Date(contract.expectedEndDate), "yyyy-MM-dd", { locale: ko }) : "",
    salesOwnerId: contract?.salesOwnerId || "",
    projectTypes: contract?.projectTypes || ([] as string[]),
    devModes: contract?.devModes || ([] as string[]),
    notes: contract?.notes || "",
  })

  const [milestones, setMilestones] = useState<Omit<Milestone, "id" | "contractId">[]>(
    contract?.milestones?.map((m) => ({
      kind: m.kind,
      dueDate: m.dueDate,
      amount: m.amount,
      paid: m.paid,
      paidDate: m.paidDate,
      memo: m.memo,
    })) || [{ kind: "선금", amount: 0, dueDate: new Date(), paid: false }],
  )

  useEffect(() => {
    if (preselectedCompanyId) {
      setFormData((prev) => ({ ...prev, companyId: preselectedCompanyId }))
    }
  }, [preselectedCompanyId])

  useEffect(() => {
    if (preselectedProjectId && !contract) {
      setFormData((prev) => ({ ...prev, projectId: preselectedProjectId }))
    }
  }, [preselectedProjectId, contract])

  useEffect(() => {
    if (contract && open) {
      setFormData({
        projectId: contract.projectId,
        projectName: contract.projectName,
        companyId: contract.companyId,
        contractName: contract.contractName || "",
        contractType: contract.contractType,
        amount: contract.amount.toString(),
        depositDate: contract.depositDate ? format(new Date(contract.depositDate), "yyyy-MM-dd", { locale: ko }) : "",
        startDate: contract.startDate ? format(new Date(contract.startDate), "yyyy-MM-dd", { locale: ko }) : "",
        expectedEndDate: contract.expectedEndDate ? format(new Date(contract.expectedEndDate), "yyyy-MM-dd", { locale: ko }) : "",
        salesOwnerId: contract.salesOwnerId,
        projectTypes: contract.projectTypes,
        devModes: contract.devModes,
        notes: contract.notes ?? "",
      })
      setMilestones(
        contract.milestones?.map((m) => ({
          kind: m.kind,
          dueDate: m.dueDate,
          amount: m.amount,
          paid: m.paid,
          paidDate: m.paidDate,
          memo: m.memo,
        })) || [{ kind: "선금", amount: 0, dueDate: new Date(), paid: false }],
      )
    }
  }, [contract, open])

  const handleMilestoneChange = (index: number, field: keyof Milestone, value: Milestone[typeof field]) => {
    setMilestones((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  const handleAddMilestone = () => {
    setMilestones((prev) => [...prev, { kind: "중도금", amount: 0, dueDate: new Date(), paid: false }])
  }

  const handleRemoveMilestone = (index: number) => {
    setMilestones((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleSubmit = () => {
    // Validate required fields: projectId, companyId, salesOwnerId
    if (!formData.projectId || !formData.companyId || !formData.salesOwnerId) {
      toast({
        title: "필수 항목을 입력해주세요",
        description: "프로젝트, 회사, Sales 담당자는 필수입니다.",
        variant: "destructive",
      })
      return
    }

    // Validate contract amount
    const contractAmount = Number(formData.amount) || 0
    if (contractAmount <= 0) {
      toast({
        title: "입력값을 확인해주세요",
        description: "계약 금액은 0보다 커야 합니다.",
        variant: "destructive",
      })
      return
    }

    // Map form data to API payload format
    // Note: API expects endDate (not expectedEndDate), contractAmount (not amount)
    const payload: Omit<Contract, "id" | "createdAt" | "updatedAt"> = {
      projectId: formData.projectId,
      projectName: formData.projectName || "", // For display purposes
      companyId: formData.companyId,
      companyName: "", // Will be populated by API
      contractAmount: contractAmount, // Use contractAmount for API
      amount: contractAmount, // Keep for backward compatibility
      startDate: formData.startDate ? new Date(formData.startDate) : undefined,
      endDate: formData.expectedEndDate ? new Date(formData.expectedEndDate) : undefined, // Map expectedEndDate to endDate
      salesOwnerId: formData.salesOwnerId,
      contractType: formData.contractType,
      developmentType: formData.devModes?.[0] || undefined, // Map first devMode to developmentType
      milestones: milestones.map((milestone) => ({
        ...milestone,
        dueDate: milestone.dueDate ? new Date(milestone.dueDate) : new Date(),
      })),
      category: formData.category || formData.contractType, // Use contractType as category fallback
      projectTypes: formData.projectTypes || [],
      devModes: formData.devModes || [],
      notes: formData.notes || undefined,
    }

      // 🔍 **Add this**
    console.log("📌 Contract payload to API:", payload)
    console.log("📌 Milestones payload:", payload.milestones)


    onSubmit?.(payload)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{contract ? "계약 수정" : "신규 계약"}</DialogTitle>
          <DialogDescription>계약 정보를 입력하고 마일스톤을 설정하세요.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 overflow-y-auto flex-1 pr-2">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>프로젝트</Label>
              <ProjectCombobox
                value={formData.projectId}
                onValueChange={(value) => {
                  // Handle both formats: { id, name } object or string id
                  if (typeof value === "string") {
                    setFormData((prev) => ({ ...prev, projectId: value }))
                  } else {
                    setFormData((prev) => ({ ...prev, projectId: value.id, projectName: value.name }))
                  }
                }}
              />
            </div>
            <div className="space-y-2">
              <Label>회사 *</Label>
              <CompanyCombobox value={formData.companyId} onValueChange={(companyId) => setFormData((prev) => ({ ...prev, companyId }))} />
            </div>
            <div className="w-full">
              <Label>계약명 *</Label>
              <Textarea value={formData.contractName} onChange={(event) => setFormData((prev) => ({ ...prev, contractName: event.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>계약 유형</Label>
              <Select value={formData.contractType} onValueChange={(value) => setFormData((prev) => ({ ...prev, contractType: value as Contract["contractType"] }))}>
                <SelectTrigger>
                  <SelectValue placeholder="계약 유형 선택" />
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
              <Label>금액 (₩)</Label>
              <Input
                type="number"
                value={formData.amount}
                onChange={(event) => setFormData((prev) => ({ ...prev, amount: event.target.value }))}
                placeholder="계약 금액"
              />
            </div>
            <DateField label="계약 시작" value={formData.startDate} onChange={(startDate) => setFormData((prev) => ({ ...prev, startDate }))} />
            <DateField label="계약 종료" value={formData.expectedEndDate} onChange={(expectedEndDate) => setFormData((prev) => ({ ...prev, expectedEndDate }))} />
          </div>

          <div className="space-y-2">
            <Label>Sales 담당자 *</Label>
            <PersonCombobox
              value={formData.salesOwnerId}
              people={people}
              onValueChange={(salesOwnerId) => setFormData((prev) => ({ ...prev, salesOwnerId }))}
              placeholder="세일즈 담당자 선택"
              filterRoles={["Sales"]}
              emptyText="등록된 세일즈 담당자가 없습니다."
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium text-foreground">마일스톤</h4>
                <p className="text-xs text-muted-foreground">지급 일정과 금액을 정의하세요.</p>
              </div>
              <Button type="button" variant="outline" size="sm" className="gap-1" onClick={handleAddMilestone}>
                <Plus className="h-4 w-4" /> 추가
              </Button>
            </div>
            <div className="space-y-4">
              {milestones.map((milestone, index) => (
                <div key={`${milestone.kind}-${index}`} className="grid gap-3 rounded-md border p-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-2">
                    <Label>종류</Label>
                    <Select
                      value={milestone.kind}
                      onValueChange={(kind) => handleMilestoneChange(index, "kind", kind as Milestone["kind"])}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="선금">선금</SelectItem>
                        <SelectItem value="중도금">중도금</SelectItem>
                        <SelectItem value="잔금">잔금</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>금액</Label>
                    <Input
                      type="number"
                      value={milestone.amount}
                      onChange={(event) => handleMilestoneChange(index, "amount", Number(event.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>지급 예정일</Label>
                    <DateField
                      value={milestone.dueDate ? format(new Date(milestone.dueDate), "yyyy-MM-dd", { locale: ko }) : ""}
                      onChange={(dueDate) => handleMilestoneChange(index, "dueDate", dueDate ? new Date(dueDate) : new Date())}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>상태</Label>
                    <Select
                      value={milestone.paid ? "paid" : "pending"}
                      onValueChange={(status) => handleMilestoneChange(index, "paid", status === "paid")}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">미지급</SelectItem>
                        <SelectItem value="paid">지급 완료</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <Label>메모</Label>
                    <Textarea
                      value={milestone.memo ?? ""}
                      onChange={(event) => handleMilestoneChange(index, "memo", event.target.value)}
                      rows={2}
                    />
                  </div>
                  <div className="flex items-center justify-end">
                    <Button type="button" variant="ghost" size="sm" onClick={() => handleRemoveMilestone(index)} className="text-red-600">
                      <Trash2 className="mr-1 h-4 w-4" /> 삭제
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>비고</Label>
            <Textarea value={formData.notes} onChange={(event) => setFormData((prev) => ({ ...prev, notes: event.target.value }))} rows={3} />
          </div>
        </div>

        <DialogFooter className="mt-4 flex-shrink-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            취소
          </Button>
          <Button type="button" onClick={handleSubmit}>
            {contract ? "저장" : "생성"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [localValue, setLocalValue] = useState(value)

  useEffect(() => {
    setLocalValue(value)
  }, [value])

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-start text-left font-normal">
            {localValue ? localValue : "날짜 선택"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            selected={localValue ? new Date(localValue) : undefined}
            onSelect={(date) => {
              const formatted = date ? format(date, "yyyy-MM-dd", { locale: ko }) : ""
              setLocalValue(formatted)
              onChange(formatted)
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
