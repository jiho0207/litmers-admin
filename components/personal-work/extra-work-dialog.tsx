"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ProjectCombobox } from "@/components/ui/project-combobox"
import { Textarea } from "@/components/ui/textarea"
import type { Project } from "@/lib/types"

interface ExtraWorkDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Project[]
  selectedDate: string
  onAdd: (projectId: string, description: string, actualHours: number) => void
}

export function ExtraWorkDialog({ open, onOpenChange, projects, selectedDate, onAdd }: ExtraWorkDialogProps) {
  const [projectId, setProjectId] = useState("")
  const [description, setDescription] = useState("")
  const [actualHours, setActualHours] = useState("")

  const handleSubmit = () => {
    if (!projectId || !description || !actualHours) {
      return
    }

    onAdd(projectId, description, Number.parseFloat(actualHours))

    // Reset form
    setProjectId("")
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
          <div className="space-y-2">
            <Label htmlFor="project">프로젝트 *</Label>
            <ProjectCombobox
              projects={projects.map((p) => ({ id: p.id, name: p.name }))}
              value={projectId}
              onValueChange={setProjectId}
              placeholder="프로젝트 선택"
              className="w-full"
            />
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
          <Button onClick={handleSubmit} disabled={!projectId || !description || !actualHours}>
            등록
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
