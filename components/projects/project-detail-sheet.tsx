"use client"

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Plus, Trash2 } from "lucide-react"
import type { Project, WorkItem } from "@/lib/types"
import { formatDate } from "@/lib/utils/format"
import { useToast } from "@/hooks/use-toast"

interface ProjectDetailSheetProps {
  project: Project | null
  open: boolean
  onOpenChange: (open: boolean) => void
  contracts: Array<{ id: string; projectName: string }>
  people: Array<{ id: string; name: string; role: string }>
  onUpdate: (projectId: string, updates: Partial<Project>) => void
}

export function ProjectDetailSheet({
  project,
  open,
  onOpenChange,
  contracts,
  people,
  onUpdate,
}: ProjectDetailSheetProps) {
  const { toast } = useToast()

  if (!project) return null

  const contract = contracts.find((c) => project.contractIds.includes(c.id)) // Changed: contractIds is now an array

  const handleDeleteWorkItem = (workItemId: string) => {
    const updatedWorkItems = project.workItems.filter((w) => w.id !== workItemId)
    onUpdate(project.id, { workItems: updatedWorkItems })
    toast({
      title: "삭제 완료",
      description: "작업 항목이 삭제되었습니다.",
    })
  }

  // Check for over-allocation
  const checkOverAllocation = (workItem: WorkItem) => {
    const start = new Date(workItem.start)
    const end = new Date(workItem.end)

    // Find all work items for the same person in overlapping period
    const overlapping = project.workItems.filter((w) => {
      if (w.id === workItem.id || w.assigneeId !== workItem.assigneeId) return false
      const wStart = new Date(w.start)
      const wEnd = new Date(w.end)
      return wStart <= end && wEnd >= start
    })

    const totalPct = overlapping.reduce((sum, w) => sum + w.workloadPct, workItem.workloadPct)
    return totalPct > 100
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{project.name}</SheetTitle>
          <SheetDescription>프로젝트 상세 정보 및 작업 관리</SheetDescription>
        </SheetHeader>

        <div className="space-y-6 mt-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="outline">{project.status}</Badge>
              {contract && <span className="text-sm text-muted-foreground">계약: {contract.projectName}</span>}
            </div>

            <div className="space-y-2">
              <Label>총 작업 수</Label>
              <div className="text-2xl font-semibold">{project.workItems.length}개</div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">작업 항목</h3>
              <Button size="sm" className="gap-2">
                <Plus className="h-4 w-4" />
                작업 추가
              </Button>
            </div>

            <div className="space-y-3">
              {project.workItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">작업 항목이 없습니다.</p>
              ) : (
                project.workItems.map((workItem) => {
                  const person = people.find((p) => p.id === workItem.assigneeId)
                  const isOverAllocated = checkOverAllocation(workItem)

                  return (
                    <div
                      key={workItem.id}
                      className={`rounded-lg border p-4 space-y-3 ${isOverAllocated ? "border-red-300 bg-red-50" : "border-border"}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-foreground">{workItem.title}</p>
                            <Badge variant="outline" className="text-xs">
                              {workItem.role}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">{person?.name || "알 수 없음"}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteWorkItem(workItem.id)}
                          className="h-8 w-8"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>
                            {formatDate(workItem.start)} ~ {formatDate(workItem.end)}
                          </span>
                          <span>{workItem.workloadPct}% 배정</span>
                        </div>
                        <Progress value={workItem.workloadPct} className="h-2" />
                      </div>

                      {isOverAllocated && (
                        <div className="text-xs text-red-600 font-medium">⚠️ 배정률 초과 (100% 이상)</div>
                      )}

                      {workItem.memo && (
                        <div className="space-y-1">
                          <Label className="text-xs">메모</Label>
                          <p className="text-xs text-muted-foreground">{workItem.memo}</p>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
