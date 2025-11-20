"use client"

import { useMemo, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { ArrowLeft, Pencil, Save, X, Plus, Edit, Trash2, Info, Shield, ChevronDown, ChevronUp } from "lucide-react"
import { ProjectCombobox } from "@/components/ui/project-combobox"
import type { Person, Project, WorkItem, Settings } from "@/lib/types"
import { formatCurrency, formatDateTime } from "@/lib/utils/format"
import { useToast } from "@/hooks/use-toast"
import { WorkItemAssignmentDialog } from "./work-item-assignment-dialog"
import { useCreateWorkItem, useDeleteWorkItem, useUpdateWorkItem } from "@/lib/hooks/api/use-work-items"

interface PersonDetailViewProps {
  person: Person
  projects: Project[]
  settings: Settings
  auditLogs: Array<{
    id: string
    at: Date
    actor: string
    message: string
  }>
  onUpdate: (personId: string, updates: Partial<Person>) => void
  onUpdateProject: (projectId: string, updates: Partial<Project>) => void
  onBack: () => void
}

export function PersonDetailView({
  person,
  projects,
  settings,
  auditLogs,
  onUpdate,
  onUpdateProject,
  onBack,
}: PersonDetailViewProps) {
  const { toast } = useToast()
  const [isEditing, setIsEditing] = useState(false)
  const [isPermissionsExpanded, setIsPermissionsExpanded] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState<string>("")
  const [workItemDialogOpen, setWorkItemDialogOpen] = useState(false)
  const [editingWorkItem, setEditingWorkItem] = useState<{ projectId: string; workItem: WorkItem } | null>(null)
  const createWorkItemMutation = useCreateWorkItem()
  const updateWorkItemMutation = useUpdateWorkItem()
  const deleteWorkItemMutation = useDeleteWorkItem()
  const aggregatedAssignments = useMemo(
    () =>
      projects.flatMap((project) =>
        (project.workItems || []).map((item) => ({ ...item, projectId: item.projectId ?? project.id })),
      ),
    [projects],
  )

  const [formData, setFormData] = useState({
    name: person.name,
    role: person.role,
    contractType: person.contractType,
    annualSalary: person.annualSalary,
    skillStacks: person.skillStacks.join(", "),
    active: person.active,
    permissions: person.permissions || {
      viewAllPersonalWork: false,
      accessProjectManagement: false,
      viewProjectCosts: false,
      accessCompanyManagement: false,
      accessPeopleManagement: false,
      accessAdminDashboard: false,
      accessSettings: false,
    },
  })

  const personWorkItems: Array<{ project: Project; workItem: WorkItem }> = []
  projects.forEach((project) => {
    const workItems = (project.workItems || []).filter((item) => item.assigneeId === person.id)
    workItems.forEach((workItem) => {
      personWorkItems.push({ project, workItem })
    })
  })

  const currentMonth = new Date().getMonth()
  const currentYear = new Date().getFullYear()

  const currentMonthAllocation = personWorkItems.reduce((total, { workItem }) => {
    const start = new Date(workItem.start)
    const end = new Date(workItem.end)
    const monthStart = new Date(currentYear, currentMonth, 1)
    const monthEnd = new Date(currentYear, currentMonth + 1, 0)
    if (start <= monthEnd && end >= monthStart) {
      return total + workItem.workloadPct
    }
    return total
  }, 0)

  const personLogs = auditLogs.filter((log) => log.message.includes(person.id))

  const roleLabels: Record<string, string> = {
    PM: "PM",
    Designer: "디자이너",
    Dev: "개발자",
    "No-code": "노코드",
    QA: "QA",
    Sales: "세일즈",
  }

  const contractTypeLabels: Record<string, string> = {
    정규직: "정규직",
    프리랜서: "프리랜서",
    외주: "외주",
  }

  const handleSave = () => {
    const updates: Partial<Person> = {
      name: formData.name,
      role: formData.role as Person["role"],
      contractType: formData.contractType as Person["contractType"],
      annualSalary: formData.annualSalary,
      skillStacks: formData.skillStacks
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      active: formData.active,
      permissions: formData.permissions,
    }
    onUpdate(person.id, updates)
    setIsEditing(false)
    toast({
      title: "저장 완료",
      description: "인력 정보가 수정되었습니다.",
    })
  }

  const handleCancel = () => {
    setFormData({
      name: person.name,
      role: person.role,
      contractType: person.contractType,
      annualSalary: person.annualSalary,
      skillStacks: person.skillStacks.join(", "),
      active: person.active,
      permissions: person.permissions || {
        viewAllPersonalWork: false,
        accessProjectManagement: false,
        viewProjectCosts: false,
        accessCompanyManagement: false,
        accessPeopleManagement: false,
        accessAdminDashboard: false,
        accessSettings: false,
      },
    })
    setIsEditing(false)
  }

  const handleSaveWorkItem = async (projectId: string, workItemData: Omit<WorkItem, "id"> | WorkItem) => {
    try {
      if ("id" in workItemData) {
        await updateWorkItemMutation.mutateAsync({
          projectId,
          workItemId: workItemData.id,
          updates: workItemData,
        })
      } else {
        await createWorkItemMutation.mutateAsync({
          projectId,
          workItem: workItemData,
        })
      }
      setEditingWorkItem(null)
      toast({
        title: "저장 완료",
        description: "작업 항목이 저장되었습니다.",
      })
    } catch (error) {
      toast({
        title: "저장 실패",
        description: error instanceof Error ? error.message : "작업 항목 저장에 실패했습니다.",
        variant: "destructive",
      })
      throw error instanceof Error ? error : new Error("작업 항목 저장에 실패했습니다.")
    }
  }

  const handleDeleteWorkItem = async (projectId: string, workItemId: string) => {
    try {
      await deleteWorkItemMutation.mutateAsync({ projectId, workItemId })
      toast({
        title: "삭제 완료",
        description: "작업 항목이 삭제되었습니다.",
      })
    } catch (error) {
      toast({
        title: "삭제 실패",
        description: error instanceof Error ? error.message : "작업 항목 삭제에 실패했습니다.",
        variant: "destructive",
      })
    }
  }

  const permissionConfig = [
    {
      key: "viewAllPersonalWork" as const,
      label: "모두의 개인 작업 접근 가능",
      description: "기본값은 본인만 접근 가능하며, 이 옵션을 허용하면 다른 사람의 개인 작업도 볼 수 있습니다.",
    },
    {
      key: "accessProjectManagement" as const,
      label: "프로젝트 관리 메뉴 접근 가능",
      description: "프로젝트 관리 메뉴에 접근하여 프로젝트 정보를 조회하고 관리할 수 있습니다.",
    },
    {
      key: "viewProjectCosts" as const,
      label: "프로젝트 관리 메뉴 비용 확인 가능",
      description: "프로젝트 관리 메뉴에서 비용 정보를 확인할 수 있습니다.",
    },
    {
      key: "accessCompanyManagement" as const,
      label: "고객사 관리 메뉴 접근 가능",
      description: "고객사 관리 메뉴에 접근하여 고객사 정보를 조회하고 관리할 수 있습니다.",
    },
    {
      key: "accessPeopleManagement" as const,
      label: "인력 관리 메뉴 접근 가능",
      description: "인력 관리 메뉴에 접근하여 팀원 정보를 조회하고 관리할 수 있습니다.",
    },
    {
      key: "accessAdminDashboard" as const,
      label: "관리자 대시보드 접근 가능",
      description: "관리자 대시보드에 접근하여 전체 현황을 확인할 수 있습니다.",
    },
    {
      key: "accessSettings" as const,
      label: "설정 메뉴 접근 가능",
      description: "설정 메뉴에 접근하여 시스템 설정을 변경할 수 있습니다.",
    },
  ]

  const handlePermissionChange = (key: keyof Person["permissions"], value: boolean) => {
    setFormData({
      ...formData,
      permissions: {
        ...formData.permissions,
        [key]: value,
      },
    })
  }

  const handleToggleAllPermissions = (enabled: boolean) => {
    setFormData({
      ...formData,
      permissions: {
        viewAllPersonalWork: enabled,
        accessProjectManagement: enabled,
        viewProjectCosts: enabled,
        accessCompanyManagement: enabled,
        accessPeopleManagement: enabled,
        accessAdminDashboard: enabled,
        accessSettings: enabled,
      },
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold text-foreground">{person.name}</h1>
            <p className="text-sm text-muted-foreground mt-1">인력 상세 정보</p>
          </div>
        </div>
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" onClick={handleCancel} className="gap-2 bg-transparent">
                <X className="h-4 w-4" />
                취소
              </Button>
              <Button size="sm" onClick={handleSave} className="gap-2">
                <Save className="h-4 w-4" />
                저장
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)} className="gap-2">
              <Pencil className="h-4 w-4" />
              수정
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="overview">개요 및 작업</TabsTrigger>
          <TabsTrigger value="logs">로그</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Basic Info Section */}
          {isEditing ? (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">이름</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role">역할</Label>
                  <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                    <SelectTrigger id="role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PM">PM</SelectItem>
                      <SelectItem value="Designer">디자이너</SelectItem>
                      <SelectItem value="Dev">개발자</SelectItem>
                      <SelectItem value="No-code">노코드</SelectItem>
                      <SelectItem value="QA">QA</SelectItem>
                      <SelectItem value="Sales">세일즈</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contractType">계약 형태</Label>
                  <Select
                    value={formData.contractType}
                    onValueChange={(value) => setFormData({ ...formData, contractType: value })}
                  >
                    <SelectTrigger id="contractType">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="정규직">정규직</SelectItem>
                      <SelectItem value="프리랜서">프리랜서</SelectItem>
                      <SelectItem value="외주">외주</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="annualSalary">연봉</Label>
                  <Input
                    id="annualSalary"
                    type="number"
                    value={formData.annualSalary}
                    onChange={(e) => setFormData({ ...formData, annualSalary: Number(e.target.value) })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="active">활성 상태</Label>
                  <Select
                    value={formData.active ? "true" : "false"}
                    onValueChange={(value) => setFormData({ ...formData, active: value === "true" })}
                  >
                    <SelectTrigger id="active">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">활성</SelectItem>
                      <SelectItem value="false">비활성</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="skillStacks">스킬 스택 (쉼표로 구분)</Label>
                <Input
                  id="skillStacks"
                  value={formData.skillStacks}
                  onChange={(e) => setFormData({ ...formData, skillStacks: e.target.value })}
                  placeholder="React, TypeScript, Node.js"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline">{roleLabels[person.role] || person.role}</Badge>
                <Badge variant="outline">{contractTypeLabels[person.contractType] || person.contractType}</Badge>
                {person.active ? (
                  <Badge variant="outline" className="bg-green-100 text-green-800">
                    활성
                  </Badge>
                ) : (
                  <Badge variant="outline" className="bg-gray-100 text-gray-800">
                    비활성
                  </Badge>
                )}
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>연봉</Label>
                  <div className="text-lg font-semibold">{formatCurrency(person.annualSalary)}</div>
                </div>

                <div className="space-y-2">
                  <Label>현재 월 평균 배정률</Label>
                  <div className="text-lg font-semibold">
                    {currentMonthAllocation.toFixed(1)}%
                    {currentMonthAllocation > 100 && (
                      <Badge variant="outline" className="ml-2 bg-red-100 text-red-800">
                        초과
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>스킬 스택</Label>
                <div className="flex flex-wrap gap-2">
                  {person.skillStacks.map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Permissions Section */}
          <Card>
            <CardHeader>
              <div
                className="flex items-center justify-between cursor-pointer"
                onClick={() => setIsPermissionsExpanded(!isPermissionsExpanded)}
              >
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  <div>
                    <CardTitle>권한 설정</CardTitle>
                    <CardDescription>이 사용자가 접근할 수 있는 메뉴와 기능을 설정합니다.</CardDescription>
                  </div>
                </div>
                <Button variant="ghost" size="icon">
                  {isPermissionsExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                </Button>
              </div>
            </CardHeader>
            {isPermissionsExpanded && (
              <CardContent className="space-y-4">
                {isEditing ? (
                  <>
                    <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Label htmlFor="toggle-all" className="font-semibold">
                          모든 권한 일괄 설정
                        </Label>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Info className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>모든 권한을 한번에 허용하거나 비허용할 수 있습니다.</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <div className="flex items-center gap-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleAllPermissions(false)}
                          className="text-xs"
                        >
                          모두 비허용
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleAllPermissions(true)}
                          className="text-xs"
                        >
                          모두 허용
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {permissionConfig.map((permission) => (
                        <div
                          key={permission.key}
                          className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/30 transition-colors"
                        >
                          <div className="flex items-center gap-2 flex-1">
                            <Label htmlFor={permission.key} className="cursor-pointer">
                              {permission.label}
                            </Label>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Info className="h-4 w-4 text-muted-foreground" />
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                  <p>{permission.description}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                          <Switch
                            id={permission.key}
                            checked={formData.permissions[permission.key]}
                            onCheckedChange={(checked) => handlePermissionChange(permission.key, checked)}
                          />
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    {permissionConfig.map((permission) => {
                      const hasPermission = person.permissions?.[permission.key] || false
                      return (
                        <div
                          key={permission.key}
                          className="flex items-center justify-between p-4 border border-border rounded-lg"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{permission.label}</span>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Info className="h-4 w-4 text-muted-foreground" />
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                  <p>{permission.description}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                          <Badge variant={hasPermission ? "default" : "secondary"}>
                            {hasPermission ? "허용" : "비허용"}
                          </Badge>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            )}
          </Card>

          {/* Work Items Section */}
          <div className="border-t border-border pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">작업 항목 관리</h3>
              <div className="flex items-center gap-2">
                <ProjectCombobox
                  projects={projects.map((p) => ({ id: p.id, name: p.name }))}
                  value={selectedProjectId}
                  onValueChange={setSelectedProjectId}
                  placeholder="프로젝트 선택"
                  className="w-[200px]"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    if (!selectedProjectId) {
                      toast({
                        title: "프로젝트를 선택하세요",
                        description: "작업을 추가할 프로젝트를 먼저 선택해주세요.",
                        variant: "destructive",
                      })
                      return
                    }
                    setWorkItemDialogOpen(true)
                  }}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  작업 추가
                </Button>
              </div>
            </div>

            {/* Work Items Table */}
            <div className="rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>프로젝트</TableHead>
                    <TableHead>작업명</TableHead>
                    <TableHead>역할</TableHead>
                    <TableHead>기간</TableHead>
                    <TableHead>배정률</TableHead>
                    <TableHead className="text-right">작업</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {personWorkItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        배정된 작업이 없습니다.
                      </TableCell>
                    </TableRow>
                  ) : (
                    personWorkItems.map(({ project, workItem }) => (
                      <TableRow key={workItem.id}>
                        <TableCell className="font-medium">{project.name}</TableCell>
                        <TableCell>{workItem.title}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{roleLabels[workItem.role]}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(workItem.start).toLocaleDateString()} ~{" "}
                          {new Date(workItem.end).toLocaleDateString()}
                        </TableCell>
                        <TableCell>{workItem.workloadPct}%</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setSelectedProjectId(project.id)
                                setEditingWorkItem({ projectId: project.id, workItem })
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => void handleDeleteWorkItem(project.id, workItem.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4 mt-6">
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

      <WorkItemAssignmentDialog
        open={workItemDialogOpen || !!editingWorkItem}
        onOpenChange={(open) => {
          setWorkItemDialogOpen(open)
          if (!open) setEditingWorkItem(null)
        }}
        projectId={editingWorkItem?.projectId || selectedProjectId}
        person={person}
        settings={settings}
        workItem={editingWorkItem?.workItem}
        existingAssignments={aggregatedAssignments}
        onSave={handleSaveWorkItem}
      />
    </div>
  )
}
