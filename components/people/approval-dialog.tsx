"use client"

import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, Loader2, Plus, X } from "lucide-react"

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
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import type { Database } from "@/lib/supabase/types.gen"
import type { ContractType, PersonRole } from "@/lib/types"

type ApprovalRow = Database["public"]["Tables"]["approvals"]["Row"]

type ApprovalDialogProps = {
  approval: ApprovalRow | null
  mode: "approve" | "reject" | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCompleted?: () => void
}

const personRoles: PersonRole[] = ["PM", "Designer", "Dev", "No-code", "QA", "Sales"]
const contractTypes: ContractType[] = ["정규직", "계약직", "프리랜서"]

const defaultPermissions = {
  viewAllPersonalWork: false,
  accessProjectManagement: false,
  viewProjectCosts: false,
  accessCompanyManagement: false,
  accessPeopleManagement: false,
  accessAdminDashboard: false,
  accessSettings: false,
}

export function ApprovalDialog({ approval, mode, open, onOpenChange, onCompleted }: ApprovalDialogProps) {
  const { toast } = useToast()
  const [email, setEmail] = useState<string | null>(null)
  const [fetchingEmail, setFetchingEmail] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [personForm, setPersonForm] = useState({
    name: "",
    role: "Dev" as PersonRole,
    contractType: "정규직" as ContractType,
    annualSalary: "",
    active: true,
  })
  const [skillInput, setSkillInput] = useState("")
  const [skills, setSkills] = useState<string[]>([])
  const [permissions, setPermissions] = useState(defaultPermissions)
  const [rejectReason, setRejectReason] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const isApproveMode = mode === "approve" && !!approval
  const isRejectMode = mode === "reject" && !!approval

  useEffect(() => {
    if (!open || !isApproveMode) {
      setEmail(null)
      setEmailError(null)
      return
    }

    let cancelled = false
    ;(async () => {
      setFetchingEmail(true)
      setEmailError(null)
      const apiUrl = typeof window !== "undefined"
        ? `${window.location.origin}/api/approvals/${approval?.id}/user`
        : `/api/approvals/${approval?.id}/user`
      const response = await fetch(apiUrl, {
        credentials: "include",
      })
      if (cancelled) return

      if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        setEmailError(body.error ?? "사용자 정보를 불러오지 못했습니다.")
        setEmail(null)
      } else {
        const body = await response.json()
        setEmail(body.user?.email ?? approval?.email ?? null)
      }
      setFetchingEmail(false)
    })()

    return () => {
      cancelled = true
    }
  }, [open, approval?.id, approval?.email, isApproveMode])

  useEffect(() => {
    if (!open) {
      setPersonForm({
        name: "",
        role: "Dev",
        contractType: "정규직",
        annualSalary: "",
        active: true,
      })
      setSkills([])
      setSkillInput("")
      setPermissions(defaultPermissions)
      setRejectReason("")
      setEmailError(null)
    }
  }, [open])

  const addSkill = () => {
    if (skillInput.trim() && !skills.includes(skillInput.trim())) {
      setSkills((prev) => [...prev, skillInput.trim()])
      setSkillInput("")
    }
  }

  const removeSkill = (skill: string) => {
    setSkills((prev) => prev.filter((item) => item !== skill))
  }

  const togglePermission = (key: keyof typeof permissions, value: boolean) => {
    setPermissions((prev) => ({ ...prev, [key]: value }))
  }

  const canSubmitApprove =
    Boolean(email) && personForm.name.trim().length >= 2 && !fetchingEmail && !emailError && !submitting

  const handleApprove = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!approval || !canSubmitApprove) return

    setSubmitting(true)
    try {
      const response = await fetch("/api/approvals/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approvalId: approval.id,
          person: {
            name: personForm.name,
            role: personForm.role,
            contractType: personForm.contractType,
            annualSalary: personForm.annualSalary ? Number(personForm.annualSalary) : null,
            skillStacks: skills,
            active: personForm.active,
            permissions,
          },
        }),
      })

      const body = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(body.error ?? "승인 처리 중 오류가 발생했습니다.")
      }

      toast({
        title: "승인 완료",
        description: `${personForm.name} 님을 인력 목록에 추가했습니다.`,
      })
      onCompleted?.()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "승인 실패",
        description: error instanceof Error ? error.message : "알 수 없는 오류입니다.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleReject = async () => {
    if (!approval) return
    setSubmitting(true)
    try {
      const response = await fetch("/api/approvals/reject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approvalId: approval.id,
          reason: rejectReason || undefined,
        }),
      })

      const body = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(body.error ?? "거절 처리 중 오류가 발생했습니다.")
      }

      toast({
        title: "거절 완료",
        description: "요청이 안전하게 거절되었으며 계정이 삭제되었습니다.",
      })
      onCompleted?.()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "거절 실패",
        description: error instanceof Error ? error.message : "알 수 없는 오류입니다.",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const dialogTitle = mode === "approve" ? "가입 승인" : mode === "reject" ? "가입 거절" : "승인 작업"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>
            {mode === "approve"
              ? "제출된 정보를 검토하고 인력 정보를 입력한 뒤 승인을 완료하세요."
              : mode === "reject"
                ? "거절 시 해당 사용자의 계정이 삭제되며 이 작업은 되돌릴 수 없습니다."
                : "승인 또는 거절할 항목을 선택해주세요."}
          </DialogDescription>
        </DialogHeader>

        {isApproveMode && (
          <form onSubmit={handleApprove} className="space-y-6">
            <section className="space-y-3 rounded-xl border p-4">
              <h3 className="text-sm font-semibold">가입자 정보</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>이메일</Label>
                  <Input value={email ?? ""} disabled placeholder="이메일 정보를 불러오는 중..." />
                  {fetchingEmail && (
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      이메일을 확인 중입니다
                    </p>
                  )}
                  {emailError && <p className="text-xs text-destructive">{emailError}</p>}
                </div>
                <div className="space-y-2">
                  <Label>회사</Label>
                  <Input value={approval?.company ?? ""} disabled placeholder="회사 정보 없음" />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">이름 *</Label>
                  <Input
                    id="name"
                    value={personForm.name}
                    onChange={(event) => setPersonForm((prev) => ({ ...prev, name: event.target.value }))}
                    placeholder="이름 입력"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">역할</Label>
                  <Select
                    value={personForm.role}
                    onValueChange={(value: PersonRole) => setPersonForm((prev) => ({ ...prev, role: value }))}
                  >
                    <SelectTrigger id="role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {personRoles.map((role) => (
                        <SelectItem key={role} value={role}>
                          {role}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contractType">계약 형태</Label>
                  <Select
                    value={personForm.contractType}
                    onValueChange={(value: ContractType) => setPersonForm((prev) => ({ ...prev, contractType: value }))}
                  >
                    <SelectTrigger id="contractType">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {contractTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="annualSalary">연봉 (선택)</Label>
                  <Input
                    id="annualSalary"
                    type="number"
                    min="0"
                    placeholder="숫자만 입력"
                    value={personForm.annualSalary}
                    onChange={(event) => setPersonForm((prev) => ({ ...prev, annualSalary: event.target.value }))}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border bg-muted/20 p-3">
                <div>
                  <p className="text-sm font-medium">활성 상태</p>
                  <p className="text-xs text-muted-foreground">활성화된 인원만 배정 및 검색이 가능합니다.</p>
                </div>
                <Switch
                  checked={personForm.active}
                  onCheckedChange={(checked) => setPersonForm((prev) => ({ ...prev, active: checked }))}
                />
              </div>

              <div className="space-y-2">
                <Label>스킬</Label>
                <div className="flex gap-2">
                  <Input
                    value={skillInput}
                    onChange={(event) => setSkillInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault()
                        addSkill()
                      }
                    }}
                    placeholder="스킬 입력 후 Enter"
                  />
                  <Button type="button" onClick={addSkill} variant="outline">
                    <Plus className="mr-1 h-4 w-4" />
                    추가
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {skills.length === 0 && <p className="text-xs text-muted-foreground">등록된 스킬이 없습니다.</p>}
                  {skills.map((skill) => (
                    <Badge key={skill} variant="secondary" className="flex items-center gap-1">
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        className="rounded-full p-0.5 hover:bg-secondary-foreground/10"
                        aria-label={`${skill} 제거`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">권한 설정</p>
                    <p className="text-xs text-muted-foreground">필요한 권한만 선택하세요.</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const enableAll = !Object.values(permissions).every(Boolean)
                      const next = Object.keys(permissions).reduce(
                        (acc, key) => ({ ...acc, [key]: enableAll }),
                        {} as typeof permissions,
                      )
                      setPermissions(next)
                    }}
                  >
                    {Object.values(permissions).every(Boolean) ? "전체 해제" : "전체 허용"}
                  </Button>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {Object.entries({
                    viewAllPersonalWork: "모든 개인 작업 보기",
                    accessProjectManagement: "프로젝트 관리",
                    viewProjectCosts: "프로젝트 비용 보기",
                    accessCompanyManagement: "고객사 관리",
                    accessPeopleManagement: "인력 관리",
                    accessAdminDashboard: "관리자 대시보드",
                    accessSettings: "설정 접근",
                  }).map(([key, label]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between rounded-lg border bg-muted/10 px-3 py-2 text-sm"
                    >
                      <span>{label}</span>
                      <Switch
                        checked={permissions[key as keyof typeof permissions]}
                        onCheckedChange={(checked) => togglePermission(key as keyof typeof permissions, checked)}
                      />
                    </div>
                  ))}
                </div>
              </div>

            </section>

            <DialogFooter className="gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                취소
              </Button>
              <Button type="submit" disabled={!canSubmitApprove} className="min-w-[120px]">
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    승인 중...
                  </span>
                ) : (
                  "승인"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}

        {isRejectMode && (
          <div className="space-y-6">
            <div className="flex items-start gap-3 rounded-xl border border-destructive/50 bg-destructive/5 p-4">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-destructive">거절 시 계정이 영구 삭제됩니다.</p>
                <p className="text-muted-foreground">
                  이 작업은 되돌릴 수 없으며, 동일 이메일로 다시 가입해야 합니다. 필요시 사유를 남겨주세요.
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reason">거절 사유 (선택)</Label>
              <Textarea
                id="reason"
                placeholder="거절 사유를 입력하거나 비워둘 수 있습니다."
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
              />
            </div>
            <DialogFooter className="gap-2 sm:flex-row">
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                취소
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={submitting}
                className="min-w-[120px]"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    거절 중...
                  </span>
                ) : (
                  "거절 및 삭제"
                )}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
