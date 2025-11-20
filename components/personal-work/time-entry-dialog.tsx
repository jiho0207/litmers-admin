"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import type { WorkItem, Project, Settings } from "@/lib/types"
import { isWorkday } from "@/lib/time-entry/workdays"

interface TimeEntryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  workItem: (WorkItem & { project: Project }) | null
  date: string
  defaultHours: number
  existingHours?: number
  existingNotes?: string
  settings: Settings
  onSave: (hours: number, notes?: string) => Promise<void> | void
}

export function TimeEntryDialog({
  open,
  onOpenChange,
  workItem,
  date,
  defaultHours,
  existingHours,
  existingNotes,
  settings,
  onSave,
}: TimeEntryDialogProps) {
  const [hours, setHours] = useState(existingHours ?? defaultHours)
  const [notes, setNotes] = useState(existingNotes ?? "")
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    setHours(existingHours ?? defaultHours)
    setNotes(existingNotes ?? "")
  }, [existingHours, existingNotes, defaultHours, open])

  if (!workItem) {
    return null
  }

  const today = new Date().toISOString().split("T")[0]
  const isFutureDate = date > today
  const isWorkdayDate = isWorkday(date, settings)
  const isNonWorkdayWithHours = !isWorkdayDate && hours > 0

  const handleHoursChange = (value: number) => {
    setHours(value)
    
    // Show warning when entering hours on non-workday
    if (!isWorkdayDate && value > 0) {
      toast({
        title: "초과근무 승인 필요",
        description: "초과근무 승인이 필요합니다. 승인 받은 경우에만 입력해주세요.",
        variant: "default",
      })
    }
  }

  const handleSubmit = async () => {
    if (isFutureDate) {
      toast({
        title: "오류",
        description: "미래 날짜는 수정할 수 없습니다.",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      await onSave(hours, notes.trim() ? notes.trim() : undefined)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>기록: {workItem.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {workItem.project.name} · {date}
            </div>
            {!isWorkdayDate && (
              <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                비근무일
              </span>
            )}
          </div>
          
          {isNonWorkdayWithHours && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                초과근무 승인이 필요합니다. 승인 받은 경우에만 입력해주세요.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">예상 시간 (시간)</label>
            <Input
              type="number"
              step="0.1"
              value={defaultHours.toFixed(1)}
              disabled
              className="bg-muted"
            />
            <p className="text-xs text-muted-foreground">
              {isWorkdayDate ? "근무일 기준 시간" : "비근무일 (예상 시간: 0h)"}
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">실제 시간 (시간)</label>
            <Input
              type="number"
              step="0.1"
              min="0"
              value={hours.toString()}
              onChange={(e) => handleHoursChange(Number.parseFloat(e.target.value) || 0)}
              disabled={isFutureDate}
              className={isFutureDate ? "bg-muted" : ""}
            />
            {isFutureDate && (
              <p className="text-xs text-destructive">미래 날짜는 수정할 수 없습니다.</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">비고</label>
            <Textarea 
              value={notes} 
              onChange={(e) => setNotes(e.target.value)} 
              rows={3} 
              placeholder="메모를 입력하세요"
              disabled={isFutureDate}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            취소
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
