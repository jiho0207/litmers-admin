'use client';

import { useState } from "react"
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

interface LinkPersonDialogProps {
  approval: {
    id: string
    full_name: string
    email: string
    role: string
    skill_stacks: string[]
  }
  open: boolean
  onClose: () => void
}

// Mock data - will be replaced with real API data in future
const mockPeople = [
  { id: "person-1", name: "홍길동", role: "Dev" },
  { id: "person-2", name: "김영희", role: "Designer" },
  { id: "person-3", name: "박철수", role: "PM" },
]

export function LinkPersonDialog({
  approval,
  open,
  onClose,
}: LinkPersonDialogProps) {
  const [linkType, setLinkType] = useState<"existing" | "new">("new")
  const [selectedPersonId, setSelectedPersonId] = useState("")
  const [contractType, setContractType] = useState("")
  const [annualSalary, setAnnualSalary] = useState("")
  const { mutate: approveSignup, isPending } = useApproveSignup()

  const handleSubmit = async () => {
    if (linkType === "existing" && !selectedPersonId) {
      alert("연결할 인력을 선택해주세요")
      return
    }

    if (linkType === "new" && !contractType) {
      alert("계약 형태를 선택해주세요")
      return
    }

    const input = linkType === "existing"
      ? { linkedPersonId: selectedPersonId }
      : {
          createNewPerson: {
            contractType,
            annualSalary: annualSalary ? Number(annualSalary) : undefined,
          },
        }

    approveSignup(
      { approvalId: approval.id, input },
      {
        onSuccess: () => {
          setLinkType("new")
          setSelectedPersonId("")
          setContractType("")
          setAnnualSalary("")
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
            {approval.full_name} ({approval.email})의 가입을 승인합니다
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
                <RadioGroupItem value="existing" id="existing" />
                <Label htmlFor="existing" className="font-normal cursor-pointer">
                  기존 인력과 연결
                </Label>
              </div>
            </RadioGroup>
          </div>

          {linkType === "existing" && (
            <div className="space-y-2">
              <Label htmlFor="person">연결할 인력 *</Label>
              <Select value={selectedPersonId} onValueChange={setSelectedPersonId}>
                <SelectTrigger>
                  <SelectValue placeholder="인력을 선택하세요" />
                </SelectTrigger>
                <SelectContent>
                  {mockPeople.map((person) => (
                    <SelectItem key={person.id} value={person.id}>
                      {person.name} ({person.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {linkType === "new" && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg space-y-2">
                <h4 className="font-medium">신규 인력 정보</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-600">이름:</span> {approval.full_name}
                  </div>
                  <div>
                    <span className="text-gray-600">직무:</span> {approval.role}
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-600">기술 스택:</span>{" "}
                    {approval.skill_stacks.join(", ")}
                  </div>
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

