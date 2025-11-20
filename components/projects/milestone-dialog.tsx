"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import type { Milestone } from "@/lib/types"

interface MilestoneDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  milestone?: Milestone
  contractId: string // Required: Contract ID this milestone belongs to
  onSubmit: (milestone: Omit<Milestone, "id"> | Milestone) => void
}

export function MilestoneDialog({ open, onOpenChange, milestone, contractId, onSubmit }: MilestoneDialogProps) {
  const [formData, setFormData] = useState({
    kind: milestone?.kind || "선금",
    amount: milestone?.amount || 0,
    dueDate: milestone?.dueDate ? new Date(milestone.dueDate).toISOString().split("T")[0] : "",
    paid: milestone?.paid || false,
    paidDate: milestone?.paidDate ? new Date(milestone.paidDate).toISOString().split("T")[0] : "",
    memo: milestone?.memo ?? "",
  })

  useEffect(() => {
    if (milestone) {
      setFormData({
        kind: milestone.kind,
        amount: milestone.amount,
        dueDate: milestone.dueDate ? new Date(milestone.dueDate).toISOString().split("T")[0] : "",
        paid: milestone.paid,
        paidDate: milestone.paidDate ? new Date(milestone.paidDate).toISOString().split("T")[0] : "",
        memo: milestone.memo ?? "",
      })
    } else {
      setFormData({
        kind: "선금",
        amount: 0,
        dueDate: "",
        paid: false,
        paidDate: "",
        memo: "",
      })
    }
  }, [milestone, open])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const milestoneData = {
      ...formData,
      contractId, // Include contractId in milestone data
      dueDate: new Date(formData.dueDate),
      paidDate: formData.paid ? (formData.paidDate ? new Date(formData.paidDate) : new Date()) : undefined,
      memo: formData.memo?.trim() || undefined,
      ...(milestone ? { id: milestone.id, contractId: milestone.contractId } : {}),
    }
    onSubmit(milestoneData as Milestone)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{milestone ? "마일스톤 수정" : "마일스톤 추가"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="kind">구분</Label>
            <Select value={formData.kind} onValueChange={(value) => setFormData({ ...formData, kind: value })}>
              <SelectTrigger id="kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="선금">선금</SelectItem>
                <SelectItem value="중도금">중도금</SelectItem>
                <SelectItem value="잔금">잔금</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">금액 (원)</Label>
            <Input
              id="amount"
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="dueDate">예정일</Label>
            <Input
              id="dueDate"
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              required
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="paid">입금 완료</Label>
            <Switch
              id="paid"
              checked={formData.paid}
              onCheckedChange={(checked) => setFormData({ ...formData, paid: checked })}
            />
          </div>

          {formData.paid && (
            <div className="space-y-2">
              <Label htmlFor="paidDate">입금일</Label>
              <Input
                id="paidDate"
                type="date"
                value={formData.paidDate}
                onChange={(e) => setFormData({ ...formData, paidDate: e.target.value })}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="memo">메모</Label>
            <Textarea
              id="memo"
              rows={3}
              value={formData.memo}
              onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
              placeholder="마일스톤 관련 메모를 입력해주세요."
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit">{milestone ? "수정" : "추가"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
