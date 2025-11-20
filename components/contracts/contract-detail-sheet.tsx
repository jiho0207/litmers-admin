"use client"

import { useState } from "react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Plus, Trash2 } from "lucide-react"
import type { Contract, Milestone } from "@/lib/types"
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils/format"
import { getContractStatus, getMilestonesSumMismatch } from "@/lib/utils/contract-status"
import { useToast } from "@/hooks/use-toast"

interface ContractDetailSheetProps {
  contract: Contract | null
  open: boolean
  onOpenChange: (open: boolean) => void
  companies: Array<{ id: string; name: string }>
  people: Array<{ id: string; name: string }>
  auditLogs: Array<{
    id: string
    at: Date
    actor: string
    message: string
  }>
  onUpdate: (contractId: string, updates: Partial<Contract>) => void
}

export function ContractDetailSheet({
  contract,
  open,
  onOpenChange,
  companies,
  people,
  auditLogs,
  onUpdate,
}: ContractDetailSheetProps) {
  const { toast } = useToast()
  const [editedContract, setEditedContract] = useState<Contract | null>(null)

  if (!contract) return null

  const company = companies.find((c) => c.id === contract.companyId)
  const sales = people.find((p) => p.id === contract.salesOwnerId)
  const pm = contract.pmOwnerId ? people.find((p) => p.id === contract.pmOwnerId) : null
  const status = getContractStatus(contract)
  const mismatch = getMilestonesSumMismatch(contract)

  const handleSave = () => {
    if (editedContract) {
      onUpdate(contract.id, editedContract)
      toast({
        title: "Saved",
        description: "Contract information has been updated.",
      })
      setEditedContract(null)
    }
  }

  const handleMilestoneToggle = (milestoneId: string, paid: boolean) => {
    const updatedMilestones = contract.milestones.map((m) =>
      m.id === milestoneId ? { ...m, paid, paidDate: paid ? new Date() : undefined } : m,
    )
    onUpdate(contract.id, { milestones: updatedMilestones })
    toast({
      title: paid ? "Payment Completed" : "Payment Pending",
      description: "Milestone status has been updated.",
    })
  }

  const handleAddMilestone = () => {
    const newMilestone: Milestone = {
      id: `milestone-${Date.now()}`,
      kind: "Progress Payment",
      amount: 0,
      paid: false,
    }
    onUpdate(contract.id, { milestones: [...contract.milestones, newMilestone] })
  }

  const handleDeleteMilestone = (milestoneId: string) => {
    const updatedMilestones = contract.milestones.filter((m) => m.id !== milestoneId)
    onUpdate(contract.id, { milestones: updatedMilestones })
    toast({
      title: "Deleted",
      description: "Milestone has been deleted.",
    })
  }

  const contractLogs = auditLogs.filter((log) => log.message.includes(contract.id))

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{contract.projectName}</SheetTitle>
          <SheetDescription>Contract Details and Management</SheetDescription>
        </SheetHeader>

        <Tabs defaultValue="overview" className="mt-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="milestones">Milestones</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4 mt-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-sm">
                  {status}
                </Badge>
                <Badge variant="outline">{contract.contractType}</Badge>
              </div>

              <div className="grid gap-4">
                <div className="space-y-2">
                  <Label>Client</Label>
                  <div className="text-sm font-medium">{company?.name || "-"}</div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Sales</Label>
                    <div className="text-sm">{sales?.name || "-"}</div>
                  </div>
                  <div className="space-y-2">
                    <Label>PM</Label>
                    <div className="text-sm">{pm?.name || "-"}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Contract Price</Label>
                  <div className="text-lg font-semibold">{formatCurrency(contract.amount)}</div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Date</Label>
                    <div className="text-sm">{formatDate(contract.startDate)}</div>
                  </div>
                  <div className="space-y-2">
                    <Label>Expected End Date</Label>
                    <div className="text-sm">{formatDate(contract.expectedEndDate)}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Project Type</Label>
                  <div className="flex flex-wrap gap-2">
                    {contract.projectTypes.map((type) => (
                      <Badge key={type} variant="secondary">
                        {type}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Development Mode</Label>
                  <div className="flex flex-wrap gap-2">
                    {contract.devModes.map((mode) => (
                      <Badge key={mode} variant="secondary">
                        {mode}
                      </Badge>
                    ))}
                  </div>
                </div>

                {contract.notes && (
                  <div className="space-y-2">
                    <Label>Notes</Label>
                    <div className="text-sm text-muted-foreground whitespace-pre-wrap">{contract.notes}</div>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="milestones" className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium">Milestone Management</h3>
                {mismatch !== 0 && (
                  <Badge variant="outline" className="bg-yellow-100 text-yellow-800 mt-2">
                    Sum Mismatch: {formatCurrency(Math.abs(mismatch))} {mismatch > 0 ? "Over" : "Under"}
                  </Badge>
                )}
              </div>
              <Button size="sm" onClick={handleAddMilestone} className="gap-2">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            <div className="space-y-3">
              {contract.milestones.map((milestone) => (
                <div key={milestone.id} className="rounded-lg border border-border p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">{milestone.kind}</Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteMilestone(milestone.id)}
                      className="h-8 w-8"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="grid gap-3">
                    <div className="space-y-2">
                      <Label>Amount</Label>
                      <div className="text-sm font-medium">{formatCurrency(milestone.amount)}</div>
                    </div>

                    <div className="space-y-2">
                      <Label>Due Date</Label>
                      <div className="text-sm">{formatDate(milestone.dueDate)}</div>
                    </div>

                    <div className="flex items-center justify-between">
                      <Label>Payment Completed</Label>
                      <Switch
                        checked={milestone.paid}
                        onCheckedChange={(checked) => handleMilestoneToggle(milestone.id, checked)}
                      />
                    </div>

                    {milestone.paid && milestone.paidDate && (
                      <div className="space-y-2">
                        <Label>Payment Date</Label>
                        <div className="text-sm text-green-600">{formatDate(milestone.paidDate)}</div>
                      </div>
                    )}

                    {milestone.memo && (
                      <div className="space-y-2">
                        <Label>Memo</Label>
                        <div className="text-sm text-muted-foreground">{milestone.memo}</div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="logs" className="space-y-4 mt-4">
            <h3 className="text-sm font-medium">Change History</h3>
            <div className="space-y-3">
              {contractLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No change history.</p>
              ) : (
                contractLogs.map((log, index) => (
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
      </SheetContent>
    </Sheet>
  )
}
