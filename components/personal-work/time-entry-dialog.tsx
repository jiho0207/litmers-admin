"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { WorkItem, Project } from "@/lib/types"

interface TimeEntryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  workItem: (WorkItem & { project: Project }) | null
  date: string
  defaultHours: number
  existingHours?: number
  existingNotes?: string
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
  onSave,
}: TimeEntryDialogProps) {
  const [hours, setHours] = useState(existingHours ?? defaultHours)
  const [notes, setNotes] = useState(existingNotes ?? "")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setHours(existingHours ?? defaultHours)
    setNotes(existingNotes ?? "")
  }, [existingHours, existingNotes, defaultHours, open])

  if (!workItem) {
    return null
  }

  const handleSubmit = async () => {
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
          <div className="text-sm text-muted-foreground">
            {workItem.project.name} · {date}
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">실제 시간 (시간)</label>
            <Input
              type="number"
              step="0.1"
              min="0"
              value={hours.toString()}
              onChange={(e) => setHours(Number.parseFloat(e.target.value) || 0)}
            />
            <p className="text-xs text-muted-foreground">기준 시간: {defaultHours.toFixed(1)}h</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">비고</label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="메모를 입력하세요" />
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
