"use client"

import type React from "react"

import { useState } from "react"
import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useToast } from "@/hooks/use-toast"
import type { Person } from "@/lib/types"
import { X, Info } from "lucide-react"

interface PersonFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (person: Omit<Person, "id" | "createdAt" | "updatedAt">) => void
}

export function PersonFormDialog({ open, onOpenChange, onSubmit }: PersonFormDialogProps) {
  const { toast } = useToast()
  const [formData, setFormData] = useState({
    name: "",
    role: "Dev" as Person["role"],
    contractType: "정규직" as Person["contractType"],
    annualSalary: "",
    active: true,
  })
  const [skillInput, setSkillInput] = useState("")
  const [skills, setSkills] = useState<string[]>([])

  const [permissions, setPermissions] = useState({
    viewAllPersonalWork: false,
    accessProjectManagement: false,
    viewProjectCosts: false,
    accessCompanyManagement: false,
    accessPeopleManagement: false,
    accessAdminDashboard: false,
    accessSettings: false,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name) {
      toast({
        title: "입력 오류",
        description: "이름을 입력해주세요.",
        variant: "destructive",
      })
      return
    }

    onSubmit({
      name: formData.name,
      role: formData.role,
      contractType: formData.contractType,
      annualSalary: formData.annualSalary ? Number.parseFloat(formData.annualSalary) : undefined,
      skillStacks: skills,
      active: formData.active,
      permissions,
    })

    // Reset form
    setFormData({
      name: "",
      role: "Dev",
      contractType: "정규직",
      annualSalary: "",
      active: true,
    })
    setSkills([])
    setSkillInput("")
    setPermissions({
      viewAllPersonalWork: false,
      accessProjectManagement: false,
      viewProjectCosts: false,
      accessCompanyManagement: false,
      accessPeopleManagement: false,
      accessAdminDashboard: false,
      accessSettings: false,
    })
    onOpenChange(false)
  }

  const addSkill = () => {
    if (skillInput.trim() && !skills.includes(skillInput.trim())) {
      setSkills([...skills, skillInput.trim()])
      setSkillInput("")
    }
  }

  const removeSkill = (skill: string) => {
    setSkills(skills.filter((s) => s !== skill))
  }

  // Permission templates for common roles
  const permissionTemplates: Record<Person["role"], Partial<typeof permissions>> = {
    PM: {
      accessProjectManagement: true,
      viewProjectCosts: true,
      accessCompanyManagement: true,
    },
    Designer: {
      accessProjectManagement: true,
    },
    Dev: {
      accessProjectManagement: true,
    },
    "No-code": {
      accessProjectManagement: true,
    },
    QA: {
      accessProjectManagement: true,
    },
    Sales: {
      accessCompanyManagement: true,
      accessProjectManagement: true,
    },
  }

  // Apply permission template based on role
  const applyRoleTemplate = (role: Person["role"]) => {
    const template = permissionTemplates[role]
    if (template) {
      setPermissions((prev) => ({
        ...prev,
        ...template,
      }))
    }
  }

  // Watch for role changes and apply template
  React.useEffect(() => {
    if (formData.role) {
      applyRoleTemplate(formData.role)
    }
  }, [formData.role])

  const toggleAllPermissions = (enabled: boolean) => {
    setPermissions({
      viewAllPersonalWork: enabled,
      accessProjectManagement: enabled,
      viewProjectCosts: enabled,
      accessCompanyManagement: enabled,
      accessPeopleManagement: enabled,
      accessAdminDashboard: enabled,
      accessSettings: enabled,
    })
  }

  const allPermissionsEnabled = Object.values(permissions).every((p) => p)

  const permissionItems = [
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
      description: "프로젝트의 비용 정보(예상 비용, 실제 비용 등)를 확인할 수 있습니다.",
    },
    {
      key: "accessCompanyManagement" as const,
      label: "고객사 관리 메뉴 접근 가능",
      description: "고객사 정보를 조회하고 관리할 수 있습니다.",
    },
    {
      key: "accessPeopleManagement" as const,
      label: "인력 관리 메뉴 접근 가능",
      description: "인력 정보를 조회하고 관리할 수 있습니다.",
    },
    {
      key: "accessAdminDashboard" as const,
      label: "관리자 대시보드 접근 가능",
      description: "관리자 대시보드에 접근하여 전체 현황을 확인할 수 있습니다.",
    },
    {
      key: "accessSettings" as const,
      label: "설정 메뉴 접근 가능",
      description: "시스템 설정을 조회하고 변경할 수 있습니다.",
    },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>인력 추가</DialogTitle>
          <DialogDescription>새로운 인력 정보를 입력하세요.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">이름 *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="이름 입력"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">역할</Label>
              <Select value={formData.role} onValueChange={(value: any) => setFormData({ ...formData, role: value })}>
                <SelectTrigger>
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
                onValueChange={(value: any) => setFormData({ ...formData, contractType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="정규직">정규직</SelectItem>
                  <SelectItem value="계약직">계약직</SelectItem>
                  <SelectItem value="프리랜서">프리랜서</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="annualSalary">연봉</Label>
              <Input
                id="annualSalary"
                type="number"
                value={formData.annualSalary}
                onChange={(e) => setFormData({ ...formData, annualSalary: e.target.value })}
                placeholder="0"
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="skills">스킬 스택</Label>
              <div className="flex gap-2">
                <Input
                  id="skills"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      addSkill()
                    }
                  }}
                  placeholder="스킬 입력 후 Enter"
                />
                <Button type="button" onClick={addSkill}>
                  추가
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="gap-1">
                    {skill}
                    <button type="button" onClick={() => removeSkill(skill)} className="ml-1">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <div className="col-span-2 flex items-center justify-between">
              <Label htmlFor="active">활성 상태</Label>
              <Switch
                id="active"
                checked={formData.active}
                onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
              />
            </div>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>권한 설정</CardTitle>
                  <CardDescription>
                    사용자가 접근 가능한 메뉴와 기능을 설정합니다. 역할 선택 시 기본 권한이 자동으로 적용됩니다.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => applyRoleTemplate(formData.role)}
                    className="text-xs"
                  >
                    역할 템플릿 적용
                  </Button>
                  <Label htmlFor="toggle-all" className="text-sm font-normal">
                    {allPermissionsEnabled ? "모두 비허용" : "모두 허용"}
                  </Label>
                  <Switch id="toggle-all" checked={allPermissionsEnabled} onCheckedChange={toggleAllPermissions} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <TooltipProvider>
                {permissionItems.map((item) => (
                  <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={item.key} className="font-medium cursor-pointer">
                        {item.label}
                      </Label>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p>{item.description}</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <Switch
                      id={item.key}
                      checked={permissions[item.key]}
                      onCheckedChange={(checked) => setPermissions((prev) => ({ ...prev, [item.key]: checked }))}
                    />
                  </div>
                ))}
              </TooltipProvider>
            </CardContent>
          </Card>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit">등록</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
