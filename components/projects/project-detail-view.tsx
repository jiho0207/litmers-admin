"use client"

import { useMemo, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card } from "@/components/ui/card"
import { Plus, Pencil, Trash2, ArrowLeft } from "lucide-react"
import type { Project, WorkItem, Contract, Milestone, Settings } from "@/lib/types"
import { formatDate, formatDateTime, formatCurrency } from "@/lib/utils/format"
import { useToast } from "@/hooks/use-toast"
import { WorkItemDialog } from "./work-item-dialog"
import { PaymentDrawer } from "@/components/dashboard/payment-drawer"
import { ProjectCostVisualization } from "./project-cost-visualization"
import { MilestoneDialog } from "@/components/projects/milestone-dialog"
import { useMilestonesQuery, useCreateMilestone, useUpdateMilestone, useDeleteMilestone } from "@/lib/hooks/api/use-milestones"
import { useCreateWorkItem, useDeleteWorkItem, useUpdateWorkItem } from "@/lib/hooks/api/use-work-items"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface ProjectDetailViewProps {
  project: Project
  allProjects: Project[]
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
  allProjects,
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
  const [milestoneDialogOpen, setMilestoneDialogOpen] = useState(false)
  const [editingMilestone, setEditingMilestone] = useState<Milestone | undefined>()
  const [deleteMilestoneDialogOpen, setDeleteMilestoneDialogOpen] = useState(false)
  const [milestoneToDelete, setMilestoneToDelete] = useState<Milestone | undefined>()
  const createWorkItemMutation = useCreateWorkItem()
  const updateWorkItemMutation = useUpdateWorkItem()
  const deleteWorkItemMutation = useDeleteWorkItem()
  const globalWorkItems = useMemo(
    () =>
      allProjects.flatMap((proj) =>
        (proj.workItems || []).map((item) => ({ ...item, projectId: item.projectId ?? proj.id })),
      ),
    [allProjects],
  )

  const contract = contracts.find((c) => project.contractIds.includes(c.id)) // Changed: contractIds is now an array

  // Fetch milestones using the new hook
  const { data: milestones = [], isLoading: milestonesLoading } = useMilestonesQuery(contract?.id ?? "", {
    enabled: !!contract?.id,
  })
  const createMilestone = useCreateMilestone()
  const updateMilestone = useUpdateMilestone()
  const deleteMilestone = useDeleteMilestone()

  const milestoneSummary = useMemo(() => {
    if (!milestones?.length) {
      return { total: 0, paid: 0, outstanding: 0, overdue: 0 }
    }
    const total = milestones.reduce((sum, milestone) => sum + milestone.amount, 0)
    const paid = milestones.filter((milestone) => milestone.paid).reduce((sum, milestone) => sum + milestone.amount, 0)
    const outstanding = total - paid
    const overdue = milestones.filter((milestone) => {
      if (milestone.paid || !milestone.dueDate) return false
      const due = new Date(milestone.dueDate)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      return due < today
    }).length
    return { total, paid, outstanding, overdue }
  }, [milestones])

  const handleAddWorkItem = async (workItemData: Omit<WorkItem, "id">) => {
    try {
      await createWorkItemMutation.mutateAsync({ projectId: project.id, workItem: workItemData })
      toast({
        title: "추가 완료",
        description: "작업 항목이 추가되었습니다.",
      })
      // React Query will automatically refresh project data via invalidateQueries
    } catch (error) {
      toast({
        title: "추가 실패",
        description: error instanceof Error ? error.message : "작업 항목 추가에 실패했습니다.",
        variant: "destructive",
      })
      throw error // Re-throw to prevent dialog from closing
    }
  }

  const handleEditWorkItem = async (workItem: WorkItem) => {
    try {
      await updateWorkItemMutation.mutateAsync({
        projectId: project.id,
        workItemId: workItem.id,
        updates: workItem,
      })
      toast({
        title: "수정 완료",
        description: "작업 항목이 수정되었습니다.",
      })
      // React Query will automatically refresh project data via invalidateQueries
    } catch (error) {
      toast({
        title: "수정 실패",
        description: error instanceof Error ? error.message : "작업 항목 수정에 실패했습니다.",
        variant: "destructive",
      })
      throw error // Re-throw to prevent dialog from closing
    }
  }

  const [deleteWorkItemDialogOpen, setDeleteWorkItemDialogOpen] = useState(false)
  const [workItemToDelete, setWorkItemToDelete] = useState<WorkItem | undefined>()

  const handleDeleteWorkItemClick = (workItem: WorkItem) => {
    setWorkItemToDelete(workItem)
    setDeleteWorkItemDialogOpen(true)
  }

  const handleConfirmDeleteWorkItem = async () => {
    if (!workItemToDelete) return
    try {
      await deleteWorkItemMutation.mutateAsync({ projectId: project.id, workItemId: workItemToDelete.id })
      toast({
        title: "삭제 완료",
        description: "작업 항목이 삭제되었습니다.",
      })
      setDeleteWorkItemDialogOpen(false)
      setWorkItemToDelete(undefined)
      // React Query will automatically refresh project data via invalidateQueries
    } catch (error) {
      toast({
        title: "삭제 실패",
        description: error instanceof Error ? error.message : "작업 항목 삭제에 실패했습니다.",
        variant: "destructive",
      })
    }
  }

  const openEditDialog = (workItem: WorkItem) => {
    setEditingWorkItem(workItem)
    setWorkItemDialogOpen(true)
  }

  const openAddDialog = () => {
    setEditingWorkItem(undefined)
    setWorkItemDialogOpen(true)
  }

  const handleDialogSubmit = async (workItem: Omit<WorkItem, "id"> | WorkItem) => {
    try {
      if ("id" in workItem) {
        await handleEditWorkItem(workItem)
      } else {
        await handleAddWorkItem(workItem)
      }
      setWorkItemDialogOpen(false)
    } catch (error) {
      // Error is already handled in handleAddWorkItem/handleEditWorkItem
      // Don't close dialog on error
    }
  }

  const handleAddMilestone = async (milestoneData: Omit<Milestone, "id">) => {
    if (!contract) return
    try {
      await createMilestone.mutateAsync({ ...milestoneData, contractId: contract.id })
      toast({
        title: "추가 완료",
        description: "마일스톤이 추가되었습니다.",
      })
      setMilestoneDialogOpen(false)
    } catch (error) {
      toast({
        title: "추가 실패",
        description: error instanceof Error ? error.message : "마일스톤 추가에 실패했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleEditMilestone = async (milestone: Milestone) => {
    try {
      await updateMilestone.mutateAsync({ id: milestone.id, updates: milestone })
      toast({
        title: "수정 완료",
        description: "마일스톤이 수정되었습니다.",
      })
      setMilestoneDialogOpen(false)
    } catch (error) {
      toast({
        title: "수정 실패",
        description: error instanceof Error ? error.message : "마일스톤 수정에 실패했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteMilestoneClick = (milestone: Milestone) => {
    setMilestoneToDelete(milestone)
    setDeleteMilestoneDialogOpen(true)
  }

  const handleConfirmDeleteMilestone = async () => {
    if (!milestoneToDelete) return
    try {
      await deleteMilestone.mutateAsync(milestoneToDelete.id)
      toast({
        title: "삭제 완료",
        description: "마일스톤이 삭제되었습니다.",
      })
      setDeleteMilestoneDialogOpen(false)
      setMilestoneToDelete(undefined)
    } catch (error) {
      toast({
        title: "삭제 실패",
        description: error instanceof Error ? error.message : "마일스톤 삭제에 실패했습니다.",
        variant: "destructive",
      })
    }
  }

  const openCreateMilestoneDialog = () => {
    setEditingMilestone(undefined)
    setMilestoneDialogOpen(true)
  }

  const openEditMilestoneDialog = (milestone: Milestone) => {
    setEditingMilestone(milestone)
    setMilestoneDialogOpen(true)
  }

  const handleMilestoneDialogSubmit = (milestone: Omit<Milestone, "id"> | Milestone) => {
    if ("id" in milestone) {
      handleEditMilestone(milestone as Milestone)
    } else {
      handleAddMilestone(milestone)
    }
  }

  const handleMarkMilestonePaid = (milestone: Milestone) => {
    // "입금처리" 버튼 클릭 시 PaymentDrawer 열기
    setEditingPayment({
      ...milestone,
      projectId: project.id,
      projectName: project.name,
    })
    setPaymentMode("edit")
    setPaymentDrawerOpen(true)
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

  const totalContractAmount = milestones.reduce((sum, m) => sum + m.amount, 0)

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
                              onClick={() => handleDeleteWorkItemClick(workItem)}
                              className="h-8 w-8 text-destructive hover:text-destructive"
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
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Label>마일스톤</Label>
                  <Button size="sm" onClick={openCreateMilestoneDialog} className="gap-2">
                    <Plus className="h-4 w-4" />
                    마일스톤 추가
                  </Button>
                </div>
                {milestonesLoading ? (
                  <p className="text-sm text-muted-foreground">로딩 중...</p>
                ) : !milestones || milestones.length === 0 ? (
                  <p className="text-sm text-muted-foreground">마일스톤이 없습니다.</p>
                ) : (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                      <Card className="p-3">
                        <p className="text-xs text-muted-foreground">총 금액</p>
                        <p className="text-base font-semibold">{formatCurrency(milestoneSummary.total)}</p>
                      </Card>
                      <Card className="p-3">
                        <p className="text-xs text-muted-foreground">입금 완료</p>
                        <p className="text-base font-semibold text-emerald-600">{formatCurrency(milestoneSummary.paid)}</p>
                      </Card>
                      <Card className="p-3">
                        <p className="text-xs text-muted-foreground">미수금</p>
                        <p className="text-base font-semibold text-amber-600">{formatCurrency(milestoneSummary.outstanding)}</p>
                      </Card>
                      <Card className="p-3">
                        <p className="text-xs text-muted-foreground">지연 마일스톤</p>
                        <p className="text-base font-semibold text-destructive">{milestoneSummary.overdue}건</p>
                      </Card>
                    </div>
                    <div className="rounded-lg border border-border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>구분</TableHead>
                            <TableHead>금액</TableHead>
                            <TableHead>입금 상태</TableHead>
                            <TableHead>입금 예정일</TableHead>
                            <TableHead>입금 완료일</TableHead>
                            <TableHead className="w-[160px]">작업</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {milestones.map((milestone) => (
                            <TableRow key={milestone.id}>
                              <TableCell>{milestone.kind}</TableCell>
                              <TableCell>{formatCurrency(milestone.amount)}</TableCell>
                              <TableCell>
                                <Badge variant={milestone.paid ? "default" : "secondary"}>
                                  {milestone.paid ? "입금완료" : "미입금"}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-col">
                                  <span>{formatDate(milestone.dueDate)}</span>
                                  {!milestone.paid && milestone.dueDate && new Date(milestone.dueDate) < new Date() && (
                                    <span className="text-xs text-destructive">지연</span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {milestone.paid && milestone.paidDate ? formatDate(milestone.paidDate) : "-"}
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-wrap gap-1">
                                  {!milestone.paid && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8"
                                      onClick={() => handleMarkMilestonePaid(milestone)}
                                    >
                                      입금처리
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => openEditMilestoneDialog(milestone)}
                                    className="h-8 w-8"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteMilestoneClick(milestone)}
                                    className="h-8 w-8 text-destructive hover:text-destructive"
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
                  </>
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
        existingWorkItems={globalWorkItems}
      />

      <MilestoneDialog
        open={milestoneDialogOpen}
        onOpenChange={setMilestoneDialogOpen}
        milestone={editingMilestone}
        onSubmit={handleMilestoneDialogSubmit}
      />

      <PaymentDrawer
        open={paymentDrawerOpen}
        onOpenChange={setPaymentDrawerOpen}
        payment={editingPayment}
        projects={[project]}
        mode={paymentMode}
        contractId={contract?.id}
      />

      <AlertDialog open={deleteMilestoneDialogOpen} onOpenChange={setDeleteMilestoneDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>마일스톤을 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              이 작업은 되돌릴 수 없습니다. 마일스톤 정보가 영구적으로 삭제됩니다.
              {milestoneToDelete && (
                <>
                  <br />
                  <br />
                  <strong>{milestoneToDelete.kind}</strong> ({formatCurrency(milestoneToDelete.amount)})을(를) 정말
                  삭제하시겠습니까?
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteMilestone}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteWorkItemDialogOpen} onOpenChange={setDeleteWorkItemDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>작업 항목을 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              이 작업은 되돌릴 수 없습니다. 작업 항목 정보가 영구적으로 삭제됩니다.
              {workItemToDelete && (
                <>
                  <br />
                  <br />
                  <strong>{workItemToDelete.title}</strong> 작업 항목을 정말 삭제하시겠습니까?
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteWorkItem}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
