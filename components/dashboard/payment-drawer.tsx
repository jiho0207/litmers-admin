"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ProjectCombobox } from "@/components/ui/project-combobox"
import { CalendarIcon, Trash2 } from "lucide-react"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { format } from "date-fns"
import { useState, useEffect } from "react"
import type { Milestone, Project, Contract } from "@/lib/types"
import { useUpdateMilestone, useDeleteMilestone, useCreateMilestone } from "@/lib/hooks/api/use-milestones"
import { useToast } from "@/hooks/use-toast"
import { useContractsQuery } from "@/lib/hooks/api/use-contracts"

interface PaymentDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  payment?: Milestone & { projectId: string; projectName: string; contractId?: string }
  projects: Project[]
  mode: "create" | "edit"
  contractId?: string // For milestone API integration
}

export function PaymentDrawer({ open, onOpenChange, payment, projects, mode, contractId }: PaymentDrawerProps) {
  const { toast } = useToast()
  const updateMilestone = useUpdateMilestone()
  const deleteMilestone = useDeleteMilestone()
  const createMilestone = useCreateMilestone()
  const { data: contracts = [] } = useContractsQuery()
  const [entryMode, setEntryMode] = useState<"manual" | "milestone">("manual")
  const [selectedProjectForMilestone, setSelectedProjectForMilestone] = useState<string>("")
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>("")

  const [formData, setFormData] = useState({
    projectId: "",
    kind: "선금" as const,
    amount: 0,
    dueDate: new Date(),
    paid: false,
    paidDate: undefined as Date | undefined,
    memo: "",
    actualAmount: 0,
  })

  useEffect(() => {
    if (payment && mode === "edit") {
      setFormData({
        projectId: payment.projectId,
        kind: payment.kind,
        amount: payment.amount,
        dueDate: payment.dueDate || new Date(),
        paid: payment.paid,
        paidDate: payment.paidDate,
        memo: payment.memo || "",
        actualAmount: payment.paid ? payment.amount : 0,
      })
      setEntryMode("manual")
    } else {
      setFormData({
        projectId: "",
        kind: "선금",
        amount: 0,
        dueDate: new Date(),
        paid: false,
        paidDate: undefined,
        memo: "",
        actualAmount: 0,
      })
      setEntryMode("manual")
      setSelectedProjectForMilestone("")
      setSelectedMilestoneId("")
    }
  }, [payment, mode, open])

  const handleMilestoneSelect = (milestoneId: string) => {
    setSelectedMilestoneId(milestoneId)
    const project = projects.find((p) => p.id === selectedProjectForMilestone)
    if (!project) return

    const milestone = project.milestones.find((m) => m.id === milestoneId)
    if (!milestone) return

    setFormData({
      projectId: selectedProjectForMilestone,
      kind: milestone.kind,
      amount: milestone.amount,
      dueDate: milestone.dueDate || new Date(),
      paid: milestone.paid,
      paidDate: milestone.paidDate,
      memo: milestone.memo || "",
      actualAmount: milestone.paid ? milestone.amount : 0,
    })
  }

  const handleSave = async () => {
    try {
      const finalAmount = formData.paid ? formData.actualAmount : formData.amount

      if (mode === "create") {
        // Find contract for the selected project
        const project = projects.find((p) => p.id === formData.projectId)
        if (!project) {
          toast({
            title: "오류",
            description: "프로젝트를 선택해주세요.",
            variant: "destructive",
          })
          return
        }

        // Get the first contract for this project
        const projectContract = contracts.find((c) => project.contractIds.includes(c.id))
        if (!projectContract) {
          toast({
            title: "오류",
            description: "프로젝트에 연결된 계약을 찾을 수 없습니다.",
            variant: "destructive",
          })
          return
        }

        await createMilestone.mutateAsync({
          contractId: projectContract.id,
          kind: formData.kind,
          amount: finalAmount,
          dueDate: formData.dueDate,
          paid: formData.paid,
          paidDate: formData.paidDate,
          memo: formData.memo || undefined,
        })

        toast({
          title: "생성 완료",
          description: "결제 정보가 생성되었습니다.",
        })
        onOpenChange(false)
      } else {
        // Edit mode
        if (!payment?.id) {
      toast({
        title: "오류",
        description: "마일스톤 정보가 없습니다.",
        variant: "destructive",
      })
      return
    }

        // Find contract for the payment's project
        const project = projects.find((p) => p.id === payment.projectId)
        const projectContract = project ? contracts.find((c) => project.contractIds.includes(c.id)) : null
        const finalContractId = contractId || projectContract?.id

        if (!finalContractId) {
          toast({
            title: "오류",
            description: "계약 정보를 찾을 수 없습니다.",
            variant: "destructive",
          })
          return
        }

      await updateMilestone.mutateAsync({
        id: payment.id,
        updates: {
          kind: formData.kind,
          amount: finalAmount,
          dueDate: formData.dueDate,
          paid: formData.paid,
          paidDate: formData.paidDate,
          memo: formData.memo || undefined,
        },
      })

      toast({
        title: "저장 완료",
        description: "결제 정보가 업데이트되었습니다.",
      })
      onOpenChange(false)
      }
    } catch (error) {
      toast({
        title: mode === "create" ? "생성 실패" : "저장 실패",
        description: error instanceof Error ? error.message : `결제 정보 ${mode === "create" ? "생성" : "업데이트"}에 실패했습니다.`,
        variant: "destructive",
      })
    }
  }

  const handleDelete = async () => {
    if (!payment?.id) return

    try {
      await deleteMilestone.mutateAsync(payment.id)
      toast({
        title: "삭제 완료",
        description: "결제 정보가 삭제되었습니다.",
      })
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "삭제 실패",
        description: error instanceof Error ? error.message : "결제 정보 삭제에 실패했습니다.",
        variant: "destructive",
      })
    }
  }

  const selectedProject = projects.find((p) => p.id === selectedProjectForMilestone)
  const availableMilestones = selectedProject?.milestones || []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add Payment" : "Edit Payment"}</DialogTitle>
          <DialogDescription>{mode === "create" ? "Enter new payment information" : "Update payment information"}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {mode === "edit" && payment && (
            <p className="text-sm text-muted-foreground">Project and Type is already selected</p>
          )}

          {mode === "create" && (
            <div className="space-y-2">
              <Label>Entry Mode</Label>
              <RadioGroup value={entryMode} onValueChange={(v: any) => setEntryMode(v)}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="manual" id="manual" />
                  <Label htmlFor="manual" className="font-normal cursor-pointer">
                    Other (Manual Entry)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="milestone" id="milestone" />
                  <Label htmlFor="milestone" className="font-normal cursor-pointer">
                    Select Project (From Milestone)
                  </Label>
                </div>
              </RadioGroup>
            </div>
          )}

          {entryMode === "milestone" && mode === "create" && (
            <>
              <div className="space-y-2">
                <Label>Select Project</Label>
                <ProjectCombobox
                  projects={projects.map((p) => ({ id: p.id, name: p.name }))}
                  value={selectedProjectForMilestone}
                  onValueChange={(v) => {
                    setSelectedProjectForMilestone(v)
                    setSelectedMilestoneId("")
                  }}
                  placeholder="Select project"
                  className="w-full"
                />
              </div>

              {selectedProjectForMilestone && availableMilestones.length > 0 && (
                <div className="space-y-2">
                  <Label>Select Milestone</Label>
                  <div className="border rounded-lg divide-y max-h-[200px] overflow-y-auto">
                    {availableMilestones.map((milestone) => (
                      <button
                        key={milestone.id}
                        type="button"
                        onClick={() => handleMilestoneSelect(milestone.id)}
                        className={`w-full p-3 text-left hover:bg-muted/50 transition-colors ${
                          selectedMilestoneId === milestone.id ? "bg-muted" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="font-medium">{milestone.kind}</div>
                            <div className="text-sm text-muted-foreground">{milestone.amount.toLocaleString()}₩</div>
                            {milestone.dueDate && (
                              <div className="text-xs text-muted-foreground">
                                {format(milestone.dueDate, "MMM dd, yyyy")}
                              </div>
                            )}
                          </div>
                          {milestone.paid && (
                            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Paid</span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedProjectForMilestone && availableMilestones.length === 0 && (
                <p className="text-sm text-muted-foreground">No milestones found for this project.</p>
              )}
            </>
          )}

          {(entryMode === "manual" || selectedMilestoneId || mode === "edit") && (
            <>
              {mode === "create" && entryMode === "manual" && (
                <div className="space-y-2">
                  <Label>Project</Label>
                  <ProjectCombobox
                    projects={projects.map((p) => ({ id: p.id, name: p.name }))}
                    value={formData.projectId}
                    onValueChange={(v) => setFormData({ ...formData, projectId: v })}
                    placeholder="Select project"
                    className="w-full"
                  />
                </div>
              )}

              {/* Payment Type - Only show in create mode */}
              {mode === "create" && (
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={formData.kind} onValueChange={(v: any) => setFormData({ ...formData, kind: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="선금">Down Payment</SelectItem>
                      <SelectItem value="중도금">Interim Payment</SelectItem>
                      <SelectItem value="잔금">Final Payment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex items-center justify-between">
                <Label htmlFor="paid-status">Payment Completed</Label>
                <Switch
                  id="paid-status"
                  checked={formData.paid}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      paid: checked,
                      paidDate: checked ? new Date() : undefined,
                      actualAmount: checked ? formData.amount : 0,
                    })
                  }
                />
              </div>

              {!formData.paid ? (
                <div className="space-y-2">
                  <Label>Expected Amount</Label>
                  <Input
                    type="number"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    placeholder="0"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Actual Amount</Label>
                  <Input
                    type="number"
                    value={formData.actualAmount}
                    onChange={(e) => setFormData({ ...formData, actualAmount: Number(e.target.value) })}
                    placeholder="0"
                  />
                  <p className="text-xs text-muted-foreground">Expected: {formData.amount.toLocaleString()}₩</p>
                </div>
              )}

              <div className="space-y-2">
                <Label>Expected Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start bg-transparent">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(formData.dueDate, "MMM dd, yyyy")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={formData.dueDate}
                      onSelect={(date) => date && setFormData({ ...formData, dueDate: date })}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {formData.paid && (
                <div className="space-y-2">
                  <Label>Actual Payment Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start bg-transparent">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {formData.paidDate ? format(formData.paidDate, "MMM dd, yyyy") : "Select date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={formData.paidDate}
                        onSelect={(date) => setFormData({ ...formData, paidDate: date })}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              )}

              <div className="space-y-2">
                <Label>Memo</Label>
                <Textarea
                  value={formData.memo}
                  onChange={(e) => setFormData({ ...formData, memo: e.target.value })}
                  placeholder="Enter memo"
                  rows={3}
                />
              </div>
            </>
          )}
        </div>

        <DialogFooter className="gap-2">
          {mode === "edit" && (
            <Button variant="destructive" onClick={handleDelete} className="mr-auto">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={mode === "edit" && !payment?.id}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
