"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Pencil, Trash2, ArrowLeft } from "lucide-react"
import type { Project, WorkItem, Contract, Milestone, Settings } from "@/lib/types"
import { formatDate, formatDateTime, formatCurrency } from "@/lib/utils/format"
import { useToast } from "@/hooks/use-toast"
import { WorkItemDialog } from "./work-item-dialog"
import { PaymentDrawer } from "@/components/dashboard/payment-drawer"
import { ProjectCostVisualization } from "./project-cost-visualization"

interface ProjectDetailViewProps {
  project: Project
  contracts: Contract[]
  people: Array<{ id: string; name: string; role: string; annualSalary?: number }>
  settings: Settings
  auditLogs: Array<{
    id: string
    at: Date
    actor: string
    message: string
  }>
  onUpdate: (projectId: string, updates: Partial<Project>) => void
  onUpdateContract: (contractId: string, updates: Partial<Contract>) => void
  onBack: () => void
}

export function ProjectDetailView({
  project,
  contracts,
  people,
  settings,
  auditLogs,
  onUpdate,
  onUpdateContract,
  onBack,
}: ProjectDetailViewProps) {
  const { toast } = useToast()
  const [workItemDialogOpen, setWorkItemDialogOpen] = useState(false)
  const [editingWorkItem, setEditingWorkItem] = useState<WorkItem | undefined>()
  const [paymentDrawerOpen, setPaymentDrawerOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState<
    (Milestone & { projectId: string; projectName: string }) | undefined
  >()
  const [paymentMode, setPaymentMode] = useState<"create" | "edit">("create")

  const contract = contracts.find((c) => c.id === project.contractId)

  const handleAddWorkItem = (workItemData: Omit<WorkItem, "id">) => {
    const newWorkItem: WorkItem = {
      ...workItemData,
      id: `work-${Date.now()}`,
    }
    onUpdate(project.id, { workItems: [newWorkItem, ...(project.workItems || [])] })
    toast({
      title: "추가 완료",
      description: "작업 항목이 추가되었습니다.",
    })
  }

  const handleEditWorkItem = (workItem: WorkItem) => {
    const updatedWorkItems = (project.workItems || []).map((w) => (w.id === workItem.id ? workItem : w))
    onUpdate(project.id, { workItems: updatedWorkItems })
    toast({
      title: "수정 완료",
      description: "작업 항목이 수정되었습니다.",
    })
  }

  const handleDeleteWorkItem = (workItemId: string) => {
    const updatedWorkItems = (project.workItems || []).filter((w) => w.id !== workItemId)
    onUpdate(project.id, { workItems: updatedWorkItems })
    toast({
      title: "삭제 완료",
      description: "작업 항목이 삭제되었습니다.",
    })
  }

  const openEditDialog = (workItem: WorkItem) => {
    setEditingWorkItem(workItem)
    setWorkItemDialogOpen(true)
  }

  const openAddDialog = () => {
    setEditingWorkItem(undefined)
    setWorkItemDialogOpen(true)
  }

  const handleDialogSubmit = (workItem: Omit<WorkItem, "id"> | WorkItem) => {
    if ("id" in workItem) {
      handleEditWorkItem(workItem)
    } else {
      handleAddWorkItem(workItem)
    }
  }

  const handleAddMilestone = (milestoneData: Omit<Milestone, "id">) => {
    if (!contract) return
    const newMilestone: Milestone = {
      ...milestoneData,
      id: `milestone-${Date.now()}`,
    }
    onUpdateContract(contract.id, { milestones: [...(contract.milestones || []), newMilestone] })
    toast({
      title: "추가 완료",
      description: "마일스톤이 추가되었습니다.",
    })
  }

  const handleEditMilestone = (milestone: Milestone) => {
    if (!contract) return
    const updatedMilestones = (contract.milestones || []).map((m) => (m.id === milestone.id ? milestone : m))
    onUpdateContract(contract.id, { milestones: updatedMilestones })
    toast({
      title: "수정 완료",
      description: "마일스톤이 수정되었습니다.",
    })
  }

  const handleDeleteMilestone = (milestoneId: string) => {
    if (!contract) return
    const updatedMilestones = (contract.milestones || []).filter((m) => m.id !== milestoneId)
    onUpdateContract(contract.id, { milestones: updatedMilestones })
    toast({
      title: "삭제 완료",
      description: "마일스톤이 삭제되었습니다.",
    })
  }

  const openEditPaymentDialog = (milestone: Milestone) => {
    setEditingPayment({
      ...milestone,
      projectId: project.id,
      projectName: project.name,
    })
    setPaymentMode("edit")
    setPaymentDrawerOpen(true)
  }

  const openAddPaymentDialog = () => {
    setEditingPayment(undefined)
    setPaymentMode("create")
    setPaymentDrawerOpen(true)
  }

  const projectLogs = auditLogs.filter((log) => log.message.includes(project.id))

  const totalContractAmount = contract?.milestones?.reduce((sum, m) => sum + m.amount, 0) || 0

  const getHourlyRate = (personId: string): number => {
    const person = people.find((p) => p.id === personId)
    if (!person || !person.annualSalary) return 0
    // Assuming 250 work days per year
    const workDaysPerYear = 250
    return person.annualSalary / (workDaysPerYear * settings.workHoursPerDay)
  }

  const calculateExpectedCost = (workItem: WorkItem): number => {
    const workDays = Math.ceil(
      (new Date(workItem.end).getTime() - new Date(workItem.start).getTime()) / (1000 * 60 * 60 * 24),
    )
    const dailyHours = (settings.workHoursPerDay * workItem.workloadPct) / 100
    const totalHours = workDays * dailyHours
    const hourlyRate = getHourlyRate(workItem.assigneeId)
    return totalHours * hourlyRate
  }

  const calculateActualCost = (workItem: WorkItem): number => {
    const actualHours = (workItem.actuals || []).reduce((h, a) => h + a.hours, 0)
    const hourlyRate = getHourlyRate(workItem.assigneeId)
    return actualHours * hourlyRate
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{project.name}</h1>
          <p className="text-sm text-muted-foreground mt-1">프로젝트 상세 정보</p>
        </div>
      </div>

      {contract && (
        <ProjectCostVisualization project={project} contract={contract} settings={settings} people={people} />
      )}

      <Tabs defaultValue="work" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="work">작업 항목</TabsTrigger>
          <TabsTrigger value="contract">계약 정보</TabsTrigger>
          <TabsTrigger value="logs">로그</TabsTrigger>
        </TabsList>

        <TabsContent value="work" className="space-y-4 mt-6">
          {contract && (
            <div className="rounded-lg border border-border p-4 bg-muted/50">
              <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">총 계약금액</Label>
                  <div className="text-sm font-semibold">{formatCurrency(totalContractAmount)}</div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">계약 유형</Label>
                  <div className="text-sm">{contract.contractType}</div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">개발 방식</Label>
                  <div className="text-sm">{contract.devModes?.join(", ") || "-"}</div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">프로젝트 유형</Label>
                  <div className="text-sm">{contract.projectTypes?.join(", ") || "-"}</div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">시작일</Label>
                  <div className="text-sm">{contract.startDate ? formatDate(contract.startDate) : "-"}</div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">종료예정일</Label>
                  <div className="text-sm">{contract.expectedEndDate ? formatDate(contract.expectedEndDate) : "-"}</div>
                </div>
              </div>
              {contract.notes && (
                <div className="mt-3 pt-3 border-t border-border">
                  <Label className="text-xs text-muted-foreground">특이사항</Label>
                  <div className="text-sm mt-1">{contract.notes}</div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">작업 항목 관리</h3>
            <Button size="sm" onClick={openAddDialog} className="gap-2">
              <Plus className="h-4 w-4" />
              추가
            </Button>
          </div>

          {!project.workItems || project.workItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">작업 항목이 없습니다.</p>
          ) : (
            <div className="rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>작업명</TableHead>
                    <TableHead>담당자</TableHead>
                    <TableHead>역할</TableHead>
                    <TableHead>배정률</TableHead>
                    <TableHead>시작일</TableHead>
                    <TableHead>종료일</TableHead>
                    <TableHead className="text-right">예상 비용</TableHead>
                    <TableHead className="text-right">실제 비용</TableHead>
                    <TableHead className="w-[100px]">작업</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {project.workItems.map((workItem) => {
                    const person = people.find((p) => p.id === workItem.assigneeId)
                    const expectedCost = calculateExpectedCost(workItem)
                    const actualCost = calculateActualCost(workItem)

                    return (
                      <TableRow key={workItem.id}>
                        <TableCell className="font-medium">{workItem.title}</TableCell>
                        <TableCell>{person?.name || "-"}</TableCell>
                        <TableCell>{workItem.role}</TableCell>
                        <TableCell>{workItem.workloadPct}%</TableCell>
                        <TableCell>{formatDate(workItem.start)}</TableCell>
                        <TableCell>{formatDate(workItem.end)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(expectedCost)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(actualCost)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(workItem)}
                              className="h-8 w-8"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteWorkItem(workItem.id)}
                              className="h-8 w-8"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="contract" className="space-y-4 mt-6">
          {contract ? (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{contract.contractType}</Badge>
                  <Badge variant="outline">{project.status}</Badge>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>프로젝트명</Label>
                    <div className="text-sm font-medium">{contract.projectName}</div>
                  </div>

                  <div className="space-y-2">
                    <Label>총 계약금액</Label>
                    <div className="text-lg font-semibold">{formatCurrency(totalContractAmount)}</div>
                  </div>

                  <div className="space-y-2">
                    <Label>시작일</Label>
                    <div className="text-sm">{contract.startDate ? formatDate(contract.startDate) : "-"}</div>
                  </div>

                  <div className="space-y-2">
                    <Label>종료예정일</Label>
                    <div className="text-sm">
                      {contract.expectedEndDate ? formatDate(contract.expectedEndDate) : "-"}
                    </div>
                  </div>
                </div>

                {contract.projectTypes && contract.projectTypes.length > 0 && (
                  <div className="space-y-2">
                    <Label>프로젝트 유형</Label>
                    <div className="flex flex-wrap gap-2">
                      {contract.projectTypes.map((type) => (
                        <Badge key={type} variant="secondary">
                          {type}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {contract.devModes && contract.devModes.length > 0 && (
                  <div className="space-y-2">
                    <Label>개발 방식</Label>
                    <div className="flex flex-wrap gap-2">
                      {contract.devModes.map((mode) => (
                        <Badge key={mode} variant="secondary">
                          {mode}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {contract.notes && (
                  <div className="space-y-2">
                    <Label>특이사항</Label>
                    <div className="text-sm text-muted-foreground whitespace-pre-wrap">{contract.notes}</div>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>마일스톤</Label>
                  <Button size="sm" onClick={openAddPaymentDialog} className="gap-2">
                    <Plus className="h-4 w-4" />
                    추가
                  </Button>
                </div>
                {!contract.milestones || contract.milestones.length === 0 ? (
                  <p className="text-sm text-muted-foreground">마일스톤이 없습니다.</p>
                ) : (
                  <div className="rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>구분</TableHead>
                          <TableHead>금액</TableHead>
                          <TableHead>예정일</TableHead>
                          <TableHead>입금 상태</TableHead>
                          <TableHead className="w-[100px]">작업</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {contract.milestones.map((milestone) => (
                          <TableRow key={milestone.id}>
                            <TableCell>{milestone.kind}</TableCell>
                            <TableCell>{formatCurrency(milestone.amount)}</TableCell>
                            <TableCell>{formatDate(milestone.dueDate)}</TableCell>
                            <TableCell>
                              <Badge variant={milestone.paid ? "default" : "secondary"}>
                                {milestone.paid ? "입금완료" : "미입금"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openEditPaymentDialog(milestone)}
                                  className="h-8 w-8"
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteMilestone(milestone.id)}
                                  className="h-8 w-8"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">연결된 계약 정보가 없습니다.</p>
          )}
        </TabsContent>

        <TabsContent value="logs" className="space-y-4 mt-6">
          <h3 className="text-sm font-medium">변경 이력</h3>
          <div className="space-y-3">
            {projectLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground">변경 이력이 없습니다.</p>
            ) : (
              projectLogs.map((log) => (
                <div key={log.id} className="border-b border-border pb-3 last:border-0">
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

      <WorkItemDialog
        open={workItemDialogOpen}
        onOpenChange={setWorkItemDialogOpen}
        workItem={editingWorkItem}
        people={people}
        settings={settings}
        onSubmit={handleDialogSubmit}
      />

      <PaymentDrawer
        open={paymentDrawerOpen}
        onOpenChange={setPaymentDrawerOpen}
        payment={editingPayment}
        projects={[project]}
        mode={paymentMode}
      />
    </div>
  )
}
