"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface ExtraWorkDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: unknown[] // Not used anymore, but kept for backward compatibility
  selectedDate: string
  onAdd: (projectId: string, description: string, actualHours: number) => void
}

export function ExtraWorkDialog({ open, onOpenChange, selectedDate, onAdd }: ExtraWorkDialogProps) {
  const [description, setDescription] = useState("")
  const [actualHours, setActualHours] = useState("")

  const handleSubmit = () => {
    if (!description || !actualHours) {
      return
    }

    // projectId is not needed anymore - will use "litmers project" automatically
    // Pass empty string as projectId, handleAddExtraWork will ignore it
    onAdd("", description, Number.parseFloat(actualHours))

    // Reset form
    setDescription("")
    setActualHours("")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>추가 작업 등록</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
            추가 작업은 "litmers project"에 자동으로 등록됩니다.
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">작업 내용 *</Label>
            <Textarea
              id="description"
              placeholder="추가 작업 내용을 입력하세요"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="actualHours">실제 시간 (시간) *</Label>
            <Input
              id="actualHours"
              type="number"
              step="0.1"
              min="0"
              placeholder="0.0"
              value={actualHours}
              onChange={(e) => setActualHours(e.target.value)}
            />
          </div>

          <div className="text-sm text-muted-foreground">선택일: {selectedDate}</div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            취소
          </Button>
          <Button onClick={handleSubmit} disabled={!description || !actualHours}>
            등록
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
