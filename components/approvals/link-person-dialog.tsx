'use client';

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { useApproveSignup } from "@/lib/hooks/use-approvals"
import type { ApprovalRequest, PersonRole } from "@/lib/types"

interface LinkPersonDialogProps {
  approval: ApprovalRequest
  open: boolean
  onClose: () => void
}

const ROLE_OPTIONS: PersonRole[] = ["PM", "Designer", "Dev", "No-code", "QA", "Sales"]

export function LinkPersonDialog({
  approval,
  open,
  onClose,
}: LinkPersonDialogProps) {
  const [linkType, setLinkType] = useState<"existing" | "new">("new")
  const [selectedPersonId, setSelectedPersonId] = useState("")
  const [contractType, setContractType] = useState("")
  const [annualSalary, setAnnualSalary] = useState("")
  const [newPersonRole, setNewPersonRole] = useState<PersonRole | "">("")
  const [newPersonName, setNewPersonName] = useState("")
  const [skillStacks, setSkillStacks] = useState("")
  const { mutate: approveSignup, isPending } = useApproveSignup()

  useEffect(() => {
    if (open) {
      setLinkType(approval.candidatePeople.length > 0 ? "existing" : "new")
      setSelectedPersonId("")
      setContractType("")
      setAnnualSalary("")
      setNewPersonRole("")
      setSkillStacks("")
      setNewPersonName(approval.user.fullName ?? "")
    }
  }, [open, approval])

  const candidateOptions = useMemo(() => approval.candidatePeople, [approval.candidatePeople])

  const handleSubmit = async () => {
    if (linkType === "existing" && !selectedPersonId) {
      alert("연결할 인력을 선택해주세요")
      return
    }

    if (linkType === "new" && !contractType) {
      alert("계약 형태를 선택해주세요")
      return
    }

    if (linkType === "new" && !newPersonName.trim()) {
      alert("이름을 입력해주세요")
      return
    }

    if (linkType === "new" && !newPersonRole) {
      alert("직무를 선택해주세요")
      return
    }

    const skillStackArray = skillStacks
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)

    approveSignup(
      {
        approvalId: approval.id,
        input:
          linkType === "existing"
            ? {
                linkedPersonId: selectedPersonId,
                createNewPerson: false,
              }
            : {
                createNewPerson: true,
                newPersonData: {
                  name: newPersonName.trim(),
                  role: newPersonRole as PersonRole,
                  contractType,
                  annualSalary: annualSalary ? Number(annualSalary) : undefined,
                  skillStacks: skillStackArray.length ? skillStackArray : undefined,
                },
              },
      },
      {
        onSuccess: () => {
          setLinkType("new")
          setSelectedPersonId("")
          setContractType("")
          setAnnualSalary("")
          setNewPersonRole("")
          setSkillStacks("")
          setNewPersonName("")
          onClose()
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>회원가입 승인</DialogTitle>
          <DialogDescription>
            {approval.user.fullName ?? "이름 정보 없음"} ({approval.user.email ?? "이메일 정보 없음"})의 가입을 승인합니다
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="space-y-3">
            <Label>승인 방식</Label>
            <RadioGroup value={linkType} onValueChange={(v) => setLinkType(v as "existing" | "new")}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="new" id="new" />
                <Label htmlFor="new" className="font-normal cursor-pointer">
                  신규 인력으로 등록
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="existing" id="existing" disabled={candidateOptions.length === 0} />
                <Label
                  htmlFor="existing"
                  className="font-normal cursor-pointer"
                >
                  기존 인력과 연결
                  {candidateOptions.length === 0 && (
                    <span className="ml-2 text-xs text-muted-foreground">(후보 없음)</span>
                  )}
                </Label>
              </div>
            </RadioGroup>
          </div>

          {linkType === "existing" && candidateOptions.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="person">연결할 인력 *</Label>
              <Select value={selectedPersonId} onValueChange={setSelectedPersonId}>
                <SelectTrigger>
                  <SelectValue placeholder="인력을 선택하세요" />
                </SelectTrigger>
                <SelectContent>
                  {candidateOptions.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      {person.name ?? "이름 없음"}{person.role ? ` (${person.role})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {linkType === "new" && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                <h4 className="font-medium">신규 인력 정보</h4>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="newPersonName">이름 *</Label>
                    <Input
                      id="newPersonName"
                      value={newPersonName}
                      onChange={(e) => setNewPersonName(e.target.value)}
                      placeholder="이름을 입력하세요"
                      disabled={isPending}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPersonRole">직무 *</Label>
                    <Select
                      value={newPersonRole}
                      onValueChange={(value) => setNewPersonRole(value as PersonRole)}
                      disabled={isPending}
                    >
                      <SelectTrigger id="newPersonRole">
                        <SelectValue placeholder="직무를 선택하세요" />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLE_OPTIONS.map((role) => (
                          <SelectItem key={role} value={role}>
                            {role}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="newPersonStacks">기술 스택 (선택)</Label>
                  <Input
                    id="newPersonStacks"
                    value={skillStacks}
                    onChange={(e) => setSkillStacks(e.target.value)}
                    placeholder="React, TypeScript, ..."
                    disabled={isPending}
                  />
                  <p className="text-xs text-muted-foreground">쉼표(,)로 구분하여 입력하세요</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="contractType">계약 형태 *</Label>
                <Select value={contractType} onValueChange={setContractType}>
                  <SelectTrigger>
                    <SelectValue placeholder="계약 형태를 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="정규직">정규직</SelectItem>
                    <SelectItem value="계약직">계약직</SelectItem>
                    <SelectItem value="프리랜서">프리랜서</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="annualSalary">연봉 (선택)</Label>
                <Input
                  id="annualSalary"
                  type="number"
                  placeholder="원 단위로 입력"
                  value={annualSalary}
                  onChange={(e) => setAnnualSalary(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            취소
          </Button>
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending ? "처리 중..." : "승인"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
