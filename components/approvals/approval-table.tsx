'use client';

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ApprovalActionDialog } from "./approval-action-dialog"
import { LinkPersonDialog } from "./link-person-dialog"
import { useApprovals } from "@/lib/hooks/use-approvals"
import type { Approval } from "@/lib/api-client/approvals"

type ActionType = "approve" | "reject" | null

export function ApprovalTable() {
  const { data: approvals = [], isLoading, error } = useApprovals()
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null)
  const [actionType, setActionType] = useState<ActionType>(null)
  const [showLinkDialog, setShowLinkDialog] = useState(false)

  const handleApprove = (approval: Approval) => {
    setSelectedApproval(approval)
    setShowLinkDialog(true)
  }

  const handleReject = (approval: Approval) => {
    setSelectedApproval(approval)
    setActionType("reject")
  }

  const closeDialogs = () => {
    setSelectedApproval(null)
    setActionType(null)
    setShowLinkDialog(false)
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
      </div>
    )
  }

  if (error) {
    console.error('Approvals loading error:', error);
    return (
      <div className="text-center py-12">
        <div className="text-red-600 font-semibold mb-2">
          데이터 로드 중 오류가 발생했습니다
        </div>
        <div className="text-sm text-gray-600">
          {error instanceof Error ? error.message : '알 수 없는 오류'}
        </div>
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
              <TableHead>직무</TableHead>
              <TableHead>기술 스택</TableHead>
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
                  <TableCell className="font-medium">{approval.full_name}</TableCell>
                  <TableCell>{approval.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{approval.role}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {approval.skill_stacks.map((skill) => (
                        <Badge key={skill} variant="secondary" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>{new Date(approval.created_at).toLocaleDateString("ko-KR")}</TableCell>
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

      {selectedApproval && showLinkDialog && (
        <LinkPersonDialog
          approval={selectedApproval}
          open={showLinkDialog}
          onClose={closeDialogs}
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

