"use client"

import { useMemo, useState, useEffect } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Plus, Pencil, Trash2, ArrowLeft, Edit2, Save, X, CalendarIcon, CheckCircle, AlertTriangle } from "lucide-react"
import { format } from "date-fns"
import { ko } from "date-fns/locale"
import { isBefore } from "date-fns"
import type { Project, WorkItem, Contract, Milestone, Settings } from "@/lib/types"
import { formatDate, formatDateTime, formatCurrency } from "@/lib/utils/format"
import { useToast } from "@/hooks/use-toast"
import { WorkItemDialog } from "./work-item-dialog"
import { PaymentDrawer } from "@/components/dashboard/payment-drawer"
import { ProjectCostVisualization } from "./project-cost-visualization"
import { MilestoneDialog } from "@/components/projects/milestone-dialog"
import { ContractFormDialog } from "@/components/contracts/contract-form-dialog"
import { useMilestonesQuery, useCreateMilestone, useUpdateMilestone, useDeleteMilestone } from "@/lib/hooks/api/use-milestones"
import { useCreateWorkItem, useDeleteWorkItem, useUpdateWorkItem } from "@/lib/hooks/api/use-work-items"
import { useCreateContract, useUpdateContract, useDeleteContract } from "@/lib/hooks/api/use-contracts"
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
  onViewContract?: (contract: Contract) => void // New: navigate to contract detail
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
  onViewContract,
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

  // Get all contracts for this project
  const projectContracts = contracts.filter((c) => project.contractIds.includes(c.id))
  const primaryContract = projectContracts[0] // For backward compatibility

  // Fetch milestones using the new hook (from primary contract for backward compatibility)
  const { data: milestones = [], isLoading: milestonesLoading } = useMilestonesQuery(primaryContract?.id ?? "", {
    enabled: !!primaryContract?.id,
  })
  const createMilestone = useCreateMilestone()
  const updateMilestone = useUpdateMilestone()
  const deleteMilestone = useDeleteMilestone()
  const updateContract = useUpdateContract()
  const createContract = useCreateContract()
  const deleteContract = useDeleteContract()
  
  // Contract creation/editing dialog state
  const [contractDialogOpen, setContractDialogOpen] = useState(false)
  const [editingContract, setEditingContract] = useState<Contract | undefined>()
  const [deleteContractDialogOpen, setDeleteContractDialogOpen] = useState(false)
  const [contractToDelete, setContractToDelete] = useState<Contract | undefined>()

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
    if (!primaryContract) return
    try {
      await createMilestone.mutateAsync({ ...milestoneData, contractId: primaryContract.id })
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

  const handleCreateContract = async (contractData: Omit<Contract, "id" | "createdAt" | "updatedAt">) => {
    try {
      // Ensure projectId is set to current project
      const payload = {
        ...contractData,
        projectId: project.id,
        projectName: project.name,
      }
      await createContract.mutateAsync(payload)

      toast({
        title: "추가 완료",
        description: "계약이 추가되었습니다.",
      })
      setContractDialogOpen(false)
      setEditingContract(undefined)
    } catch (error) {
      toast({
        title: "추가 실패",
        description: error instanceof Error ? error.message : "계약 추가에 실패했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleUpdateContract = async (contractData: Omit<Contract, "id" | "createdAt" | "updatedAt">) => {
    if (!editingContract) return

    try {
      await updateContract.mutateAsync({
        id: editingContract.id,
        updates: contractData,
      })

      toast({
        title: "수정 완료",
        description: "계약이 수정되었습니다.",
      })
      setContractDialogOpen(false)
      setEditingContract(undefined)
    } catch (error) {
      toast({
        title: "수정 실패",
        description: error instanceof Error ? error.message : "계약 수정에 실패했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteContractClick = (contract: Contract) => {
    setContractToDelete(contract)
    setDeleteContractDialogOpen(true)
  }

  const handleConfirmDeleteContract = async () => {
    if (!contractToDelete) return
    
    try {
      await deleteContract.mutateAsync(contractToDelete.id)
      
      toast({
        title: "삭제 완료",
        description: "계약이 삭제되었습니다.",
      })
      setDeleteContractDialogOpen(false)
      setContractToDelete(undefined)
    } catch (error) {
      toast({
        title: "삭제 실패",
        description: error instanceof Error ? error.message : "계약 삭제에 실패했습니다.",
        variant: "destructive",
      })
    }
  }

  const openCreateContractDialog = () => {
    setEditingContract(undefined)
    setContractDialogOpen(true)
  }

  const openEditContractDialog = (contract: Contract) => {
    setEditingContract(contract)
    setContractDialogOpen(true)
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

  // Format date in local timezone to avoid timezone offset issues
  const formatLocalDate = (dateString: string): Date | undefined => {
    if (!dateString) return undefined
    const [year, month, day] = dateString.split("-").map(Number)
    return new Date(year, month - 1, day)
  }

  const handleSaveContract = async () => {
    if (!primaryContract) return

    try {
      const updates: Partial<Contract> = {
        devModes: editedContract.devModes,
        projectTypes: editedContract.projectTypes,
        startDate: editedContract.startDate ? formatLocalDate(editedContract.startDate) : undefined,
        expectedEndDate: editedContract.expectedEndDate ? formatLocalDate(editedContract.expectedEndDate) : undefined,
      }

      await updateContract.mutateAsync({ id: primaryContract.id, updates })
      
      // Also update project if needed
      const projectUpdates: Partial<Project> = {
        devModes: editedContract.devModes,
        projectTypes: editedContract.projectTypes,
        startDate: editedContract.startDate ? formatLocalDate(editedContract.startDate) : undefined,
        expectedEndDate: editedContract.expectedEndDate ? formatLocalDate(editedContract.expectedEndDate) : undefined,
      }
      onUpdate(project.id, projectUpdates)

      toast({
        title: "저장 완료",
        description: "계약 정보가 업데이트되었습니다.",
      })
      setIsEditingContract(false)
    } catch (error) {
      toast({
        title: "저장 실패",
        description: error instanceof Error ? error.message : "계약 정보를 업데이트하지 못했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleCancelEditContract = () => {
    if (primaryContract) {
      setEditedContract({
        devModes: primaryContract.devModes || [],
        projectTypes: primaryContract.projectTypes || [],
        startDate: primaryContract.startDate ? format(new Date(primaryContract.startDate), "yyyy-MM-dd", { locale: ko }) : "",
        expectedEndDate: primaryContract.expectedEndDate ? format(new Date(primaryContract.expectedEndDate), "yyyy-MM-dd", { locale: ko }) : "",
      })
    }
    setIsEditingContract(false)
  }

  const toggleProjectType = (type: string) => {
    setEditedContract({
      ...editedContract,
      projectTypes: editedContract.projectTypes.includes(type)
        ? editedContract.projectTypes.filter((t) => t !== type)
        : [...editedContract.projectTypes, type],
    })
  }

  const toggleDevMode = (mode: string) => {
    setEditedContract({
      ...editedContract,
      devModes: editedContract.devModes.includes(mode)
        ? editedContract.devModes.filter((m) => m !== mode)
        : [...editedContract.devModes, mode],
    })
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

      {primaryContract && (
        <ProjectCostVisualization project={project} contract={primaryContract} settings={settings} people={people} />
      )}

      {/* Project Information (TO-BE: lightweight fields only) */}
      <Card>
        <CardHeader>
          <CardTitle>프로젝트 정보</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label>프로젝트명</Label>
              <div className="text-sm font-medium">{project.name}</div>
            </div>
            <div className="space-y-2">
              <Label>회사</Label>
              <div className="text-sm">
                {(() => {
                  const companyId = primaryContract?.companyId || project.companyId
                  // Company name will be passed from parent or fetched separately
                  return "-"
                })()}
              </div>
            </div>
            <div className="space-y-2">
              <Label>담당 세일즈</Label>
              <div className="text-sm">{people.find((p) => p.id === project.salesOwnerId)?.name || "-"}</div>
            </div>
            <div className="space-y-2">
              <Label>담당 PM</Label>
              <div className="text-sm">{project.pmOwnerId ? people.find((p) => p.id === project.pmOwnerId)?.name || "-" : "-"}</div>
            </div>
            <div className="space-y-2">
              <Label>프로젝트 유형</Label>
              <div className="flex flex-wrap gap-2">
                {project.projectTypes && project.projectTypes.length > 0 ? (
                  project.projectTypes.map((type) => (
                    <Badge key={type} variant="secondary">
                      {type}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">-</span>
                )}
              </div>
            </div>
            {project.notes && (
              <div className="space-y-2">
                <Label>특이사항</Label>
                <div className="text-sm text-muted-foreground whitespace-pre-wrap">{project.notes}</div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Contracts List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>계약 목록</CardTitle>
            <Button size="sm" onClick={openCreateContractDialog} className="gap-2">
              <Plus className="h-4 w-4" />
              계약 추가
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {projectContracts.length === 0 ? (
            <p className="text-sm text-muted-foreground">등록된 계약이 없습니다.</p>
          ) : (
            <div className="space-y-4">
              {projectContracts.map((contract) => {
                const milestoneList = contract.milestones || []
                return (
                  <Card key={contract.id} className="border border-border bg-card">
                    <CardContent className="space-y-4">
                      <div className="space-y-1">
                        <p className="text-lg font-semibold text-foreground">{contract.projectName}</p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span>[{contract.contractType}]</span>
                          <span>{formatCurrency(contract.contractAmount ?? contract.amount)}</span>
                        </div>
                      </div>

                      <div className="space-y-4 border-t border-border/70 pt-4">
                        {milestoneList.length === 0 ? (
                          <p className="text-sm text-muted-foreground">등록된 마일스톤이 없습니다.</p>
                        ) : (
                          <div className="space-y-3">
                            {milestoneList.map((milestone) => {
                              const dueDate = milestone.dueDate ? new Date(milestone.dueDate) : undefined
                              const isDelayed =
                                !milestone.paid && dueDate ? isBefore(dueDate, new Date()) : false
                              const statusLabel = milestone.paid
                                ? "입금완료"
                                : isDelayed
                                ? "지연됨"
                                : "미지급"
                              const statusIcon = milestone.paid ? (
                                <CheckCircle className="h-3.5 w-3.5 text-success" />
                              ) : isDelayed ? (
                                <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                              ) : null
                              const statusColor = milestone.paid
                                ? "text-success"
                                : isDelayed
                                ? "text-destructive"
                                : "text-muted-foreground"
                              const dueLabel = dueDate
                                ? format(dueDate, "yyyy-MM-dd", { locale: ko })
                                : "미정"

                              return (
                                <div key={milestone.id ?? `${milestone.kind}-${dueLabel}`} className="space-y-1">
                                  <div className="flex items-center justify-between text-sm font-medium">
                                    <span>{milestone.kind}</span>
                                    <span className="text-muted-foreground">
                                      {formatCurrency(milestone.amount)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>{dueLabel} 예정</span>
                                    <span className={`flex items-center gap-1 font-medium ${statusColor}`}>
                                      {statusIcon}
                                      {statusLabel}
                                    </span>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            openEditContractDialog(contract)
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteContractClick(contract)
                          }}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => onViewContract?.(contract)}>
                          상세보기
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="work" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="work">작업 항목</TabsTrigger>
          <TabsTrigger value="logs">로그</TabsTrigger>
        </TabsList>

        <TabsContent value="work" className="space-y-4 mt-6">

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

        {/* Contract tab removed - contract information moved to Contract Detail page */}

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
        contractId={primaryContract?.id ?? ""}
        onSubmit={handleMilestoneDialogSubmit}
      />

      <PaymentDrawer
        open={paymentDrawerOpen}
        onOpenChange={setPaymentDrawerOpen}
        payment={editingPayment}
        projects={[project]}
        mode={paymentMode}
        contractId={primaryContract?.id}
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

      <ContractFormDialog
        open={contractDialogOpen}
        onOpenChange={(open) => {
          setContractDialogOpen(open)
          if (!open) {
            setEditingContract(undefined)
          }
        }}
        contract={editingContract}
        preselectedCompanyId={project.companyId}
        preselectedProjectId={project.id} // Pre-fill project ID when creating new contract
        people={people.map((person) => ({ id: person.id, name: person.name, role: person.role }))}
        onSubmit={editingContract ? handleUpdateContract : handleCreateContract}
      />

      <AlertDialog open={deleteContractDialogOpen} onOpenChange={setDeleteContractDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>계약을 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              이 작업은 되돌릴 수 없습니다. 계약 정보와 관련된 마일스톤이 영구적으로 삭제됩니다.
              {contractToDelete && (
                <>
                  <br />
                  <br />
                  <strong>{contractToDelete.projectName}</strong> 계약을 정말 삭제하시겠습니까?
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteContract}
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
