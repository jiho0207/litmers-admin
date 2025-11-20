"use client"

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Plus, Trash2, Star } from "lucide-react"
import type { Company } from "@/lib/types"
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils/format"
import { getContractStatus } from "@/lib/utils/contract-status"
import { useToast } from "@/hooks/use-toast"

interface CompanyDetailSheetProps {
  company: Company | null
  open: boolean
  onOpenChange: (open: boolean) => void
  contracts: Array<{
    id: string
    companyId: string
    projectName: string
    amount: number
    startDate?: Date
    milestones: Array<{ paid: boolean }>
  }>
  auditLogs: Array<{
    id: string
    at: Date
    actor: string
    message: string
  }>
  onUpdate: (companyId: string, updates: Partial<Company>) => void
}

export function CompanyDetailSheet({
  company,
  open,
  onOpenChange,
  contracts,
  auditLogs,
  onUpdate,
}: CompanyDetailSheetProps) {
  const { toast } = useToast()

  if (!company) return null

  const companyContracts = contracts.filter((c) => c.companyId === company.id)
  const companyLogs = auditLogs.filter((log) => log.message.includes(company.id) || log.message.includes(company.name))

  const handleDeleteContact = (contactId: string) => {
    const updatedContacts = company.contacts.filter((c) => c.id !== contactId)
    onUpdate(company.id, { contacts: updatedContacts })
    toast({
      title: "삭제 완료",
      description: "담당자가 삭제되었습니다.",
    })
  }

  const handleTogglePrimary = (contactId: string) => {
    const updatedContacts = company.contacts.map((c) => ({
      ...c,
      isPrimary: c.id === contactId,
    }))
    onUpdate(company.id, { contacts: updatedContacts })
    toast({
      title: "주 담당자 변경",
      description: "주 담당자가 변경되었습니다.",
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{company.name}</SheetTitle>
          <SheetDescription>회사 상세 정보 및 관리</SheetDescription>
        </SheetHeader>

        <Tabs defaultValue="info" className="mt-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="info">기본정보</TabsTrigger>
            <TabsTrigger value="contracts">관련 계약</TabsTrigger>
            <TabsTrigger value="logs">변경 로그</TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-4 mt-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>회사명</Label>
                <div className="text-lg font-semibold">{company.name}</div>
              </div>

              {company.notes && (
                <div className="space-y-2">
                  <Label>메모</Label>
                  <div className="text-sm text-muted-foreground whitespace-pre-wrap">{company.notes}</div>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>담당자 ({company.contacts.length}명)</Label>
                  <Button size="sm" className="gap-2">
                    <Plus className="h-4 w-4" />
                    추가
                  </Button>
                </div>

                <div className="space-y-3">
                  {company.contacts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">담당자가 없습니다.</p>
                  ) : (
                    company.contacts.map((contact) => (
                      <div key={contact.id} className="rounded-lg border border-border p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-foreground">{contact.name}</p>
                            {contact.isPrimary && (
                              <Badge variant="outline" className="bg-yellow-100 text-yellow-800 gap-1">
                                <Star className="h-3 w-3 fill-current" />주 담당자
                              </Badge>
                            )}
                          </div>
                          <div className="flex gap-1">
                            {!contact.isPrimary && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleTogglePrimary(contact.id)}
                                className="h-8 w-8"
                                title="주 담당자로 설정"
                              >
                                <Star className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteContact(contact.id)}
                              className="h-8 w-8"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        <div className="grid gap-2 text-sm">
                          {contact.phone && (
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">전화:</span>
                              <span>{contact.phone}</span>
                            </div>
                          )}
                          {contact.email && (
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">이메일:</span>
                              <span>{contact.email}</span>
                            </div>
                          )}
                          {contact.businessRegNumber && (
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">사업자번호:</span>
                              <span>{contact.businessRegNumber}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="contracts" className="space-y-4 mt-4">
            <h3 className="text-sm font-medium">관련 계약 ({companyContracts.length}건)</h3>
            <div className="space-y-3">
              {companyContracts.length === 0 ? (
                <p className="text-sm text-muted-foreground">관련 계약이 없습니다.</p>
              ) : (
                companyContracts.map((contract) => {
                  const status = getContractStatus(contract)
                  return (
                    <div key={contract.id} className="rounded-lg border border-border p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-foreground">{contract.projectName}</p>
                        <Badge variant="outline">{status}</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">계약금액: {formatCurrency(contract.amount)}</div>
                      <div className="text-xs text-muted-foreground">시작일: {formatDate(contract.startDate)}</div>
                    </div>
                  )
                })
              )}
            </div>
          </TabsContent>

          <TabsContent value="logs" className="space-y-4 mt-4">
            <h3 className="text-sm font-medium">변경 이력</h3>
            <div className="space-y-3">
              {companyLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">변경 이력이 없습니다.</p>
              ) : (
                companyLogs.map((log, index) => (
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
