"use client"

import type React from "react"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import type { WorkItem, Person, Settings } from "@/lib/types"
import { evaluateWorkloadConflict } from "@/lib/work-items/workload"

interface WorkItemDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  workItem?: WorkItem
  people: Person[]
  settings: Settings
  onSubmit: (workItem: Omit<WorkItem, "id"> | WorkItem) => Promise<void>
  existingWorkItems: WorkItem[]
}

// ✅ 하루 실제 근무시간 기록 구조 추가
interface WorkItemActual {
  date: string // YYYY-MM-DD
  hours: number
}

export function WorkItemDialog({
  open,
  onOpenChange,
  workItem,
  people,
  settings,
  onSubmit,
  existingWorkItems,
}: WorkItemDialogProps) {
  const [formData, setFormData] = useState<Omit<WorkItem, "id">>({
    assigneeId: workItem?.assigneeId || "",
    role: workItem?.role || "Dev",
    title: workItem?.title || "",
    memo: workItem?.memo || "",
    start: workItem?.start || new Date(),
    end: workItem?.end || new Date(),
    workloadPct: workItem?.workloadPct || 0,
    // ✅ 기존 workItem에 실제 근무시간 기록이 있으면 복원
    actuals: workItem?.actuals || [],
  })

  const [personOpen, setPersonOpen] = useState(false)

  // ✅ 근무일 계산 함수 (설정된 workDaysByMonth 기반)
  const calculateWorkDays = (start: Date, end: Date): string[] => {
    const startDate = new Date(start)
    const endDate = new Date(end)
    const days: string[] = []

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(
        2,
        "0",
      )}`
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const monthWorkDays = settings.workDaysByMonth[monthKey] ?? []
      if (monthWorkDays.includes(dateStr)) {
        days.push(dateStr)
      }
    }
    return days
  }

  const workDayList = useMemo(
    () =>
      calculateWorkDays(
        formData.start instanceof Date ? formData.start : new Date(formData.start),
        formData.end instanceof Date ? formData.end : new Date(formData.end),
      ),
    [formData.start, formData.end, settings],
  )

  // ✅ 자동 계산 (예상값 + 실제 누적)
  const calculations = useMemo(() => {
    const selectedPerson = people.find((p) => p.id === formData.assigneeId)
    const workDays = workDayList.length
    const estimatedWorkHours = (workDays * formData.workloadPct * settings.workHoursPerDay) / 100

    let estimatedCost = 0
    if (selectedPerson?.annualSalary) {
      const hourlyRate = selectedPerson.annualSalary / (12 * 4 * 5 * settings.workHoursPerDay)
      estimatedCost = estimatedWorkHours * hourlyRate
    }

    return {
      workDays,
      estimatedWorkHours: Math.round(estimatedWorkHours * 10) / 10,
      estimatedCost: Math.round(estimatedCost),
      hourlyRate: selectedPerson?.annualSalary
        ? Math.round(selectedPerson.annualSalary / (12 * 4 * 5 * settings.workHoursPerDay))
        : 0,
    }
  }, [formData.assigneeId, formData.start, formData.end, formData.workloadPct, people, settings])

  const workloadStatus = useMemo(() => {
    if (!formData.assigneeId || !formData.start || !formData.end || formData.workloadPct <= 0) {
      return null
    }
    const startDate = formData.start instanceof Date ? formData.start : new Date(formData.start)
    const endDate = formData.end instanceof Date ? formData.end : new Date(formData.end)
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return null
    }
    return evaluateWorkloadConflict(existingWorkItems, {
      id: workItem?.id,
      assigneeId: formData.assigneeId,
      start: startDate,
      end: endDate,
      workloadPct: formData.workloadPct,
      status: workItem?.status ?? "예정됨",
    })
  }, [existingWorkItems, formData.assigneeId, formData.start, formData.end, formData.workloadPct, workItem?.id, workItem?.status])

  const hasWorkloadConflict = workloadStatus?.hasConflict ?? false

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await onSubmit(workItem ? { ...workItem, ...formData } : formData)
      // Dialog will be closed by parent component on success
    } catch (error) {
      // Error is handled by parent component, keep dialog open
    }
  }

  const selectedPerson = people.find((p) => p.id === formData.assigneeId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{workItem ? "작업 항목 수정" : "작업 항목 추가"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 기본 입력 */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* 작업명 */}
            <div className="space-y-2">
              <Label htmlFor="title">작업명 *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </div>

            {/* 담당자 */}
            <div className="space-y-2">
              <Label htmlFor="assigneeId">담당자 *</Label>
              <Popover open={personOpen} onOpenChange={setPersonOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={personOpen}
                    className="w-full justify-between bg-transparent"
                  >
                    {selectedPerson ? `${selectedPerson.name} (${selectedPerson.role})` : "담당자 선택"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput placeholder="이름 검색..." />
                    <CommandList>
                      <CommandEmpty>담당자를 찾을 수 없습니다.</CommandEmpty>
                      <CommandGroup>
                        {people.map((p) => (
                          <CommandItem
                            key={p.id}
                            onSelect={() => {
                              setFormData({ ...formData, assigneeId: p.id })
                              setPersonOpen(false)
                            }}
                          >
                            <Check
                              className={cn("mr-2 h-4 w-4", formData.assigneeId === p.id ? "opacity-100" : "opacity-0")}
                            />
                            {p.name} ({p.role})
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* 역할 */}
            <div className="space-y-2">
              <Label htmlFor="role">역할 *</Label>
              <Input
                id="role"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                required
              />
            </div>

            {/* 투입률 */}
            <div className="space-y-2">
              <Label htmlFor="workloadPct">예상 투입률 (%) *</Label>
              <Input
                id="workloadPct"
                type="number"
                min="0"
                max="100"
                value={formData.workloadPct}
                onChange={(e) => setFormData({ ...formData, workloadPct: Number(e.target.value) })}
                required
              />
            </div>

            {/* 시작일 / 종료일 */}
            <div className="space-y-2">
              <Label>시작일 *</Label>
              <Input
                type="date"
                value={formData.start instanceof Date ? formData.start.toISOString().split("T")[0] : formData.start}
                onChange={(e) => setFormData({ ...formData, start: new Date(e.target.value) })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>종료일 *</Label>
              <Input
                type="date"
                value={formData.end instanceof Date ? formData.end.toISOString().split("T")[0] : formData.end}
                onChange={(e) => setFormData({ ...formData, end: new Date(e.target.value) })}
                required
              />
            </div>
          </div>

          {/* ✅ 자동 계산 결과 */}
          <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
            <h4 className="text-sm font-medium">자동 계산</h4>
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between">
                <span>근무일:</span>
                <span>{calculations.workDays}일</span>
              </div>
              <div className="flex justify-between">
                <span>예상 투입 시간:</span>
                <span>{calculations.estimatedWorkHours}시간</span>
              </div>
              {selectedPerson?.annualSalary && (
                <>
                  <div className="flex justify-between">
                    <span>시간당 비용:</span>
                    <span>{calculations.hourlyRate.toLocaleString()}원</span>
                  </div>
                  <div className="flex justify-between">
                    <span>예상 비용:</span>
                    <span>{calculations.estimatedCost.toLocaleString()}원</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {workloadStatus && (
            <div
              className={cn(
                "rounded-lg border p-4 space-y-2 text-sm",
                workloadStatus.hasConflict
                  ? "border-destructive/50 bg-destructive/5 text-destructive"
                  : "border-emerald-500/40 bg-emerald-500/5 text-foreground",
              )}
            >
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">투입 가능 용량</span>
                <span>
                  {workloadStatus.projectedPct.toFixed(1)}% / 100%
                </span>
              </div>
              {workloadStatus.hasConflict ? (
                <>
                  <p className="text-xs">
                    선택한 기간 동안 담당자의 투입률이 100%를 초과합니다. 다음 작업과 중복됩니다.
                  </p>
                  <ul className="space-y-1 text-xs">
                    {workloadStatus.conflicts.map((conflict) => (
                      <li key={conflict.id}>• {conflict.title} ({conflict.workloadPct}%)</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">
                  남은 여유 용량: {workloadStatus.availablePct.toFixed(1)}%
                </p>
              )}
            </div>
          )}

          {/* 메모 */}
          <div className="space-y-2">
            <Label htmlFor="memo">메모</Label>
            <Textarea
              id="memo"
              value={formData.memo}
              onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={hasWorkloadConflict}>
              {workItem ? "수정" : "추가"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
