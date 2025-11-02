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
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Plus, Trash2 } from "lucide-react"
import { format } from "date-fns"
import { ko } from "date-fns/locale"
import { dataStore } from "@/lib/store"
import { useToast } from "@/hooks/use-toast"
import type { Contract, Milestone } from "@/lib/types"

interface ContractFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contract?: Contract
  preselectedCompanyId?: string
}

export function ContractFormDialog({ open, onOpenChange, contract, preselectedCompanyId }: ContractFormDialogProps) {
  const { toast } = useToast()
  const [companies, setCompanies] = useState(dataStore.companies)
  const [people, setPeople] = useState(dataStore.people)

  useEffect(() => {
    // Subscribe to store changes
    const unsubscribe = dataStore.subscribe(() => {
      setCompanies(dataStore.companies)
      setPeople(dataStore.people)
    })
    return unsubscribe
  }, [])

  const salesPeople = people.filter((p) => p.role === "Sales")
  const pmPeople = people.filter((p) => p.role === "PM")

  const [formData, setFormData] = useState({
    companyId: preselectedCompanyId || contract?.companyId || "",
    projectName: contract?.projectName || "",
    category: contract?.category || "",
    contractType: contract?.contractType || ("구독제" as "구독제" | "턴키" | "유지보수" | "POC"),
    amount: contract?.amount || "",
    depositDate: contract?.depositDate ? format(new Date(contract.depositDate), "yyyy-MM-dd", { locale: ko }) : "",
    startDate: contract ? format(new Date(contract.startDate), "yyyy-MM-dd", { locale: ko }) : "",
    expectedEndDate: contract ? format(new Date(contract.expectedEndDate), "yyyy-MM-dd", { locale: ko }) : "",
    salesOwnerId: contract?.salesOwnerId || "",
    pmOwnerId: contract?.pmOwnerId || "",
    projectTypes: contract?.projectTypes || ([] as string[]),
    devModes: contract?.devModes || ([] as string[]),
    notes: contract?.notes || "",
  })

  const [milestones, setMilestones] = useState<Omit<Milestone, "id">[]>(
    contract?.milestones || [{ kind: "선금", amount: 0, dueDate: new Date(), paid: false }],
  )

  useEffect(() => {
    if (preselectedCompanyId) {
      setFormData((prev) => ({ ...prev, companyId: preselectedCompanyId }))
    }
  }, [preselectedCompanyId])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.projectName || !formData.companyId || !formData.salesOwnerId || !formData.amount) {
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>신규 계약 등록</DialogTitle>
          <DialogDescription>새로운 계약 정보를 입력하세요.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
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
              <Select
                value={formData.companyId}
                onValueChange={(value) => setFormData({ ...formData, companyId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="회사 선택" />
                </SelectTrigger>
                <SelectContent>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="contractType">계약 종류</Label>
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
              <Label htmlFor="amount">계약금액 *</Label>
              <Input
                id="amount"
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="salesOwnerId">세일즈 *</Label>
              <Select
                value={formData.salesOwnerId}
                onValueChange={(value) => setFormData({ ...formData, salesOwnerId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="세일즈 선택" />
                </SelectTrigger>
                <SelectContent>
                  {salesPeople.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      {person.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="startDate">시작일</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Input
                    id="startDate"
                    type="text"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    readOnly
                    placeholder="Select date"
                  />
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.startDate ? new Date(formData.startDate) : undefined}
                    onSelect={(date) =>
                      setFormData({ ...formData, startDate: date ? format(date, "yyyy-MM-dd", { locale: ko }) : "" })
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expectedEndDate">종료예정일</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Input
                    id="expectedEndDate"
                    type="text"
                    value={formData.expectedEndDate}
                    onChange={(e) => setFormData({ ...formData, expectedEndDate: e.target.value })}
                    readOnly
                    placeholder="Select date"
                  />
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={formData.expectedEndDate ? new Date(formData.expectedEndDate) : undefined}
                    onSelect={(date) =>
                      setFormData({
                        ...formData,
                        expectedEndDate: date ? format(date, "yyyy-MM-dd", { locale: ko }) : "",
                      })
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pmOwnerId">PM</Label>
              <Select
                value={formData.pmOwnerId}
                onValueChange={(value) => setFormData({ ...formData, pmOwnerId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="PM 선택 (선택사항)" />
                </SelectTrigger>
                <SelectContent>
                  {pmPeople.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      {person.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2 space-y-2">
              <Label>마일스톤</Label>
              <div className="space-y-2">
                {milestones.map((milestone, index) => (
                  <div key={index} className="flex gap-2 items-end">
                    <div className="flex-1 grid grid-cols-4 gap-2">
                      <Select
                        value={milestone.kind}
                        onValueChange={(value: any) => updateMilestone(index, "kind", value)}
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
                      <Input
                        type="number"
                        placeholder="금액"
                        value={milestone.amount}
                        onChange={(e) => updateMilestone(index, "amount", Number.parseFloat(e.target.value) || 0)}
                      />
                      <Popover>
                        <PopoverTrigger asChild>
                          <Input
                            type="text"
                            value={
                              milestone.dueDate instanceof Date
                                ? format(milestone.dueDate, "yyyy-MM-dd", { locale: ko })
                                : ""
                            }
                            onChange={(e) => updateMilestone(index, "dueDate", new Date(e.target.value))}
                            readOnly
                            placeholder="Select date"
                          />
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={milestone.dueDate}
                            onSelect={(date) => updateMilestone(index, "dueDate", date)}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <Input
                        placeholder="메모"
                        value={milestone.memo || ""}
                        onChange={(e) => updateMilestone(index, "memo", e.target.value)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeMilestone(index)}
                      disabled={milestones.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addMilestone}
                  className="gap-2 bg-transparent"
                >
                  <Plus className="h-4 w-4" />
                  마일스톤 추가
                </Button>
              </div>
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="notes">특이사항</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="특이사항 입력"
                rows={3}
              />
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
  )
}
