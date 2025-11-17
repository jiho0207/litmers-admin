"use client"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { WorkItem, Project, Settings } from "@/lib/types"

interface BulkTimeEntryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  workItem: (WorkItem & { project: Project }) | null
  initialDate: string
  settings: Settings
  onSubmit: (entries: Array<{ date: string; hours: number }>) => Promise<void> | void
}

const toInputDate = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value)
  return date.toISOString().split("T")[0]
}

const enumerateDates = (start: string, end: string) => {
  const dates: string[] = []
  const cursor = new Date(start)
  const last = new Date(end)
  while (cursor <= last) {
    dates.push(cursor.toISOString().split("T")[0])
    cursor.setDate(cursor.getDate() + 1)
  }
  return dates
}

export function BulkTimeEntryDialog({
  open,
  onOpenChange,
  workItem,
  initialDate,
  settings,
  onSubmit,
}: BulkTimeEntryDialogProps) {
  const [startDate, setStartDate] = useState(initialDate)
  const [endDate, setEndDate] = useState(initialDate)
  const [hoursByDate, setHoursByDate] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setStartDate(initialDate)
    setEndDate(initialDate)
    setHoursByDate({})
  }, [initialDate, open])

  const dateRange = useMemo(() => {
    if (!startDate || !endDate) return []
    return enumerateDates(startDate, endDate)
  }, [startDate, endDate])

  useEffect(() => {
    if (!workItem) return
    const defaultHours = ((settings.workHoursPerDay * workItem.workloadPct) / 100).toFixed(1)
    setHoursByDate((prev) => {
      const next = { ...prev }
      dateRange.forEach((date) => {
        if (next[date] === undefined) {
          next[date] = Number.parseFloat(defaultHours)
        }
      })
      return next
    })
  }, [dateRange, workItem, settings.workHoursPerDay])

  if (!workItem) {
    return null
  }

  const handleSubmit = async () => {
    if (!dateRange.length) return
    setSaving(true)
    try {
      const payload = dateRange.map((date) => ({
        date,
        hours: hoursByDate[date] ?? 0,
      }))
      await onSubmit(payload)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Bulk Entry: {workItem.title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">시작일</label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(toInputDate(e.target.value))} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">종료일</label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(toInputDate(e.target.value))} />
            </div>
          </div>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {dateRange.map((date) => (
              <div key={date} className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted-foreground">{date}</span>
                <Input
                  className="w-24 text-right"
                  type="number"
                  step="0.1"
                  min="0"
                  value={hoursByDate[date]?.toString() ?? "0"}
                  onChange={(e) =>
                    setHoursByDate((prev) => ({ ...prev, [date]: Number.parseFloat(e.target.value) || 0 }))
                  }
                />
              </div>
            ))}
            {dateRange.length === 0 && <p className="text-sm text-muted-foreground">날짜 범위를 선택하세요.</p>}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            취소
          </Button>
          <Button onClick={handleSubmit} disabled={saving || dateRange.length === 0}>
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
