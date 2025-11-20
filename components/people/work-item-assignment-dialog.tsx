"use client"

import type React from "react"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { WorkItem, Person, Settings } from "@/lib/types"
import { evaluateWorkloadConflict } from "@/lib/work-items/workload"

interface WorkItemAssignmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  person: Person
  settings: Settings
  workItem?: WorkItem
  existingAssignments: WorkItem[]
  onSave: (projectId: string, workItem: Omit<WorkItem, "id"> | WorkItem) => Promise<void> | void
}

export function WorkItemAssignmentDialog({
  open,
  onOpenChange,
  projectId,
  person,
  settings,
  workItem,
  existingAssignments,
  onSave,
}: WorkItemAssignmentDialogProps) {
  const [formData, setFormData] = useState({
    title: workItem?.title || "",
    memo: workItem?.memo || "",
    start: workItem?.start ? new Date(workItem.start).toISOString().split("T")[0] : "",
    end: workItem?.end ? new Date(workItem.end).toISOString().split("T")[0] : "",
    workloadPct: workItem?.workloadPct || 100,
  })

  const calculateWorkDays = (start: Date, end: Date): number => {
    const startDate = new Date(start)
    const endDate = new Date(end)
    let count = 0

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const monthWorkDays = settings.workDaysByMonth[monthKey] ?? []
      if (monthWorkDays.includes(dateStr)) {
        count++
      }
    }

    return count
  }

  const calculations = useMemo(() => {
    if (!formData.start || !formData.end) {
      return { workDays: 0, estimatedWorkHours: 0, estimatedCost: 0, hourlyRate: 0 }
    }

    const workDays = calculateWorkDays(new Date(formData.start), new Date(formData.end))
    const estimatedWorkHours = (workDays * formData.workloadPct * settings.workHoursPerDay) / 100

    let estimatedCost = 0
    let hourlyRate = 0
    if (person.annualSalary) {
      hourlyRate = Math.round(person.annualSalary / (12 * 4 * 5 * settings.workHoursPerDay))
      estimatedCost = estimatedWorkHours * hourlyRate
    }

    return {
      workDays,
      estimatedWorkHours: Math.round(estimatedWorkHours * 10) / 10,
      estimatedCost: Math.round(estimatedCost),
      hourlyRate,
    }
  }, [formData.start, formData.end, formData.workloadPct, person.annualSalary, settings])

  const workloadStatus = useMemo(() => {
    if (!formData.start || !formData.end || formData.workloadPct <= 0) {
      return null
    }
    const startDate = new Date(formData.start)
    const endDate = new Date(formData.end)
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return null
    }
    return evaluateWorkloadConflict(existingAssignments, {
      id: workItem?.id,
      assigneeId: person.id,
      start: startDate,
      end: endDate,
      workloadPct: formData.workloadPct,
      status: workItem?.status ?? "예정됨",
    })
  }, [existingAssignments, formData.end, formData.start, formData.workloadPct, person.id, workItem?.id, workItem?.status])

  const hasWorkloadConflict = workloadStatus?.hasConflict ?? false

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const workItemData = {
      ...(workItem ? { id: workItem.id } : {}),
      assigneeId: person.id,
      role: person.role,
      title: formData.title,
      memo: formData.memo,
      start: new Date(formData.start),
      end: new Date(formData.end),
      workloadPct: formData.workloadPct,
    }

    try {
      await onSave(projectId, workItemData as WorkItem)
      onOpenChange(false)
    } catch {
      // Parent handles error feedback (toast). Keep dialog open.
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{workItem ? "작업 항목 수정" : "작업 항목 추가"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">작업명 *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start">시작일 *</Label>
              <Input
                id="start"
                type="date"
                value={formData.start}
                onChange={(e) => setFormData({ ...formData, start: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end">종료일 *</Label>
              <Input
                id="end"
                type="date"
                value={formData.end}
                onChange={(e) => setFormData({ ...formData, end: e.target.value })}
                required
              />
            </div>
          </div>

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
            <p className="text-xs text-muted-foreground">0~100 사이 숫자만 입력 가능</p>
          </div>

          {formData.start && formData.end && (
            <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
              <h4 className="text-sm font-medium">자동 계산</h4>
              <div className="grid gap-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">근무일:</span>
                  <span className="font-medium">{calculations.workDays}일</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">예상 투입 시간:</span>
                  <span className="font-medium">{calculations.estimatedWorkHours}시간</span>
                </div>
                {person.annualSalary && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">시간당 비용:</span>
                      <span className="font-medium">{calculations.hourlyRate.toLocaleString()}원</span>
                    </div>
                    <div className="flex justify-between border-t pt-2">
                      <span className="text-muted-foreground font-medium">예상 비용:</span>
                      <span className="font-semibold text-primary">
                        {calculations.estimatedCost.toLocaleString()}원
                      </span>
                    </div>
                  </>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                * 계산식: (근무일 × 투입률 × 일일근무시간) / 100 = 예상 투입 시간
                <br />* 예상 비용 = 예상 투입 시간 × 시간당 비용
              </p>
            </div>
          )}

          {workloadStatus && (
            <div
              className={`rounded-lg border p-4 space-y-2 text-sm ${
                workloadStatus.hasConflict ? "border-destructive/50 bg-destructive/5 text-destructive" : "border-emerald-500/40 bg-emerald-500/5"
              }`}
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
                    이 기간에는 다른 작업과 중복되어 100%를 초과합니다. 아래 작업을 조정해주세요.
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
