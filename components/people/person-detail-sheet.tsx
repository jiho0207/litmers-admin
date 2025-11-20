"use client"

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import type { Person } from "@/lib/types"
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils/format"

interface PersonDetailSheetProps {
  person: Person | null
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Array<{
    id: string
    name: string
    workItems: Array<{
      id: string
      assigneeId: string
      title: string
      start: Date
      end: Date
      workloadPct: number
    }>
  }>
  auditLogs: Array<{
    id: string
    at: Date
    actor: string
    message: string
  }>
  onUpdate: (personId: string, updates: Partial<Person>) => void
}

export function PersonDetailSheet({
  person,
  open,
  onOpenChange,
  projects,
  auditLogs,
  onUpdate,
}: PersonDetailSheetProps) {
  if (!person) return null

  const participatingProjects = projects
    .map((project) => {
      const workItems = project.workItems.filter((w) => w.assigneeId === person.id)
      if (workItems.length === 0) return null

      const minStart = new Date(Math.min(...workItems.map((w) => new Date(w.start).getTime())))
      const maxEnd = new Date(Math.max(...workItems.map((w) => new Date(w.end).getTime())))
      const avgWorkload = Math.round(workItems.reduce((sum, w) => sum + w.workloadPct, 0) / workItems.length)

      return {
        project,
        workItems,
        period: { start: minStart, end: maxEnd },
        avgWorkload,
      }
    })
    .filter(Boolean)

  const personLogs = auditLogs.filter((log) => log.message.includes(person.id) || log.message.includes(person.name))

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{person.name}</SheetTitle>
          <SheetDescription>인력 상세 정보</SheetDescription>
        </SheetHeader>

        <Tabs defaultValue="info" className="mt-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="info">기본정보</TabsTrigger>
            <TabsTrigger value="projects">참여 프로젝트</TabsTrigger>
            <TabsTrigger value="logs">변경 로그</TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-4 mt-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline">{person.role}</Badge>
                <Badge variant="outline">{person.contractType}</Badge>
                <Badge variant="outline" className={person.active ? "bg-green-100 text-green-800" : ""}>
                  {person.active ? "활성" : "비활성"}
                </Badge>
              </div>

              <div className="grid gap-4">
                <div className="space-y-2">
                  <Label>이름</Label>
                  <div className="text-sm font-medium">{person.name}</div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>역할</Label>
                    <div className="text-sm">{person.role}</div>
                  </div>
                  <div className="space-y-2">
                    <Label>계약형태</Label>
                    <div className="text-sm">{person.contractType}</div>
                  </div>
                </div>

                {person.annualSalary && (
                  <div className="space-y-2">
                    <Label>연봉</Label>
                    <div className="text-lg font-semibold">{formatCurrency(person.annualSalary)}</div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>스킬 스택</Label>
                  <div className="flex flex-wrap gap-2">
                    {person.skillStacks.length === 0 ? (
                      <span className="text-sm text-muted-foreground">없음</span>
                    ) : (
                      person.skillStacks.map((stack) => (
                        <Badge key={stack} variant="secondary">
                          {stack}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="projects" className="space-y-4 mt-4">
            <h3 className="text-sm font-medium">참여 프로젝트 ({participatingProjects.length}개)</h3>
            <div className="space-y-3">
              {participatingProjects.length === 0 ? (
                <p className="text-sm text-muted-foreground">참여 프로젝트가 없습니다.</p>
              ) : (
                participatingProjects.map((item) => (
                  <div key={item!.project.id} className="rounded-lg border border-border p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-foreground">{item!.project.name}</p>
                      <Badge variant="outline">{item!.avgWorkload}% 평균</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(item!.period.start)} ~ {formatDate(item!.period.end)}
                    </div>
                    <div className="text-xs text-muted-foreground">{item!.workItems.length}개 작업</div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="logs" className="space-y-4 mt-4">
            <h3 className="text-sm font-medium">변경 이력</h3>
            <div className="space-y-3">
              {personLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">변경 이력이 없습니다.</p>
              ) : (
                personLogs.map((log, index) => (
                  <div key={`${log.id}-${index}`} className="border-b border-border pb-3 last:border-0">
                    <p className="text-sm text-foreground">{log.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {log.actor} · {formatDateTime(log.at)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
