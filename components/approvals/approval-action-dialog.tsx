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
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useRejectSignup } from "@/lib/hooks/use-approvals"
import type { ApprovalRequest } from "@/lib/types"

interface ApprovalActionDialogProps {
  approval: ApprovalRequest
  action: "reject"
  open: boolean
  onClose: () => void
}

export function ApprovalActionDialog({
  approval,
  action,
  open,
  onClose,
}: ApprovalActionDialogProps) {
  const [reason, setReason] = useState("")
  const { mutate: rejectSignup, isPending } = useRejectSignup()

  const handleSubmit = async () => {
    if (!reason.trim()) {
      alert("거절 사유를 입력해주세요")
      return
    }

    rejectSignup(
      { approvalId: approval.id, input: { reason } },
      {
        onSuccess: () => {
          setReason("")
          onClose()
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>회원가입 거절</DialogTitle>
          <DialogDescription>
            {approval.user.fullName ?? "이름 정보 없음"} ({approval.user.email ?? "이메일 정보 없음"})의 가입 신청을 거절합니다
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reason">거절 사유 *</Label>
            <Textarea
              id="reason"
              placeholder="거절 사유를 입력하세요..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              disabled={isPending}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isPending}>
            취소
          </Button>
          <Button variant="destructive" onClick={handleSubmit} disabled={isPending}>
            {isPending ? "처리 중..." : "거절"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
