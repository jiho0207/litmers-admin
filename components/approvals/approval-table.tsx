'use client';

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ApprovalActionDialog } from "./approval-action-dialog"
import { PersonFormDialog } from "@/components/people/person-form-dialog"
import { useApprovals, useApproveSignup } from "@/lib/hooks/use-approvals"
import { peopleApi } from "@/lib/api-client/people"
import type { ApprovalRequest, Person, SignupMatchType } from "@/lib/types"
import type { PersonPermissionsInput } from "@/lib/validation/people"

type ActionType = "approve" | "reject" | null

const toApiPermissions = (permissions?: Person["permissions"]): PersonPermissionsInput => ({
  personalWorkAccess: permissions?.viewAllPersonalWork ?? false,
  projectMenuAccess: permissions?.accessProjectManagement ?? false,
  projectCostAccess: permissions?.viewProjectCosts ?? false,
  clientMenuAccess: permissions?.accessCompanyManagement ?? false,
  workforceMenuAccess: permissions?.accessPeopleManagement ?? false,
  managerDashboardAccess: permissions?.accessAdminDashboard ?? false,
  settingsMenuAccess: permissions?.accessSettings ?? false,
})

const MATCH_TYPE_LABELS: Record<SignupMatchType, string> = {
  exact_primary: "이메일 완전 일치",
  exact_secondary: "보조 이메일 일치",
  partial: "부분 일치",
  no_match: "일치 없음",
}

export function ApprovalTable() {
  const { data: approvals = [], isLoading, error } = useApprovals()
  const { mutateAsync: approveSignup } = useApproveSignup()
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRequest | null>(null)
  const [actionType, setActionType] = useState<ActionType>(null)
  const [showPersonDialog, setShowPersonDialog] = useState(false)

  const handleApprove = (approval: ApprovalRequest) => {
    setSelectedApproval(approval)
    setShowPersonDialog(true)
  }

  const handleReject = (approval: ApprovalRequest) => {
    setSelectedApproval(approval)
    setActionType("reject")
  }

  const closeDialogs = () => {
    setSelectedApproval(null)
    setActionType(null)
    setShowPersonDialog(false)
  }

  const handlePersonSubmit = async (personInput: Omit<Person, "id" | "createdAt" | "updatedAt">) => {
    if (!selectedApproval) {
      throw new Error("선택된 승인 요청이 없습니다.")
    }

    const { permissions, ...personPayload } = personInput

    const createdPerson = await peopleApi.create({
      name: personPayload.name,
      email: personPayload.email,
      role: personPayload.role,
      contractType: personPayload.contractType,
      annualSalary: personPayload.annualSalary,
      skillStacks: personPayload.skillStacks ?? [],
      active: personPayload.active,
    })

    if (!createdPerson?.id) {
      throw new Error("신규 인력 ID를 확인할 수 없습니다. 다시 시도해주세요.")
    }

    await peopleApi.createPermissions(createdPerson.id, toApiPermissions(permissions))

    await approveSignup({
      approvalId: selectedApproval.id,
      input: {
        linkedPersonId: createdPerson.id,
        createNewPerson: false,
      },
    })

    closeDialogs()
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12 text-red-600">
        데이터 로드 중 오류가 발생했습니다
      </div>
    )
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>이름</TableHead>
              <TableHead>이메일</TableHead>
              <TableHead>후보 인력</TableHead>
              <TableHead>신청일</TableHead>
              <TableHead className="text-right">작업</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {approvals.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-gray-500 py-8">
                  승인 대기 중인 신청이 없습니다
                </TableCell>
              </TableRow>
            ) : (
              approvals.map((approval) => (
                <TableRow key={approval.id}>
                  <TableCell>
                    <div className="font-medium">{approval.user.fullName ?? "이름 정보 없음"}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="text-xs uppercase">
                        {approval.user.role}
                      </Badge>
                      {approval.user.phone && (
                        <span className="text-xs text-muted-foreground">{approval.user.phone}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{approval.user.email ?? "이메일 정보 없음"}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {MATCH_TYPE_LABELS[approval.matchType]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {approval.candidatePeople.length > 0 ? (
                      <div className="space-y-1">
                        {approval.candidatePeople.map((person) => (
                          <div key={person.id} className="text-xs text-muted-foreground">
                            {person.name ?? "이름 없음"}
                            {person.role ? ` (${person.role})` : ""}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">후보 없음</span>
                    )}
                  </TableCell>
                  <TableCell>{new Date(approval.createdAt).toLocaleDateString("ko-KR")}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleApprove(approval)}
                    >
                      승인
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleReject(approval)}
                    >
                      거절
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {selectedApproval && showPersonDialog && (
        <PersonFormDialog
          open={showPersonDialog}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) {
              closeDialogs()
            } else {
              setShowPersonDialog(true)
            }
          }}
          onSubmit={handlePersonSubmit}
          defaultValues={{
            name: selectedApproval.user.fullName ?? "",
            email: selectedApproval.user.email ?? "",
          }}
          emailReadOnly={Boolean(selectedApproval.user.email)}
        />
      )}

      {selectedApproval && actionType === "reject" && (
        <ApprovalActionDialog
          approval={selectedApproval}
          action="reject"
          open={true}
          onClose={closeDialogs}
        />
      )}
    </>
  )
}
