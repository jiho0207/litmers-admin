"use client"

import type React from "react"
import { useEffect, useMemo, useState } from "react"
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
import { Textarea } from "@/components/ui/textarea"
import { Plus } from "lucide-react"

import type { Company } from "@/lib/types"
import { useToast } from "@/hooks/use-toast"
import { CompanyFormDialog, type CompanyFormValues } from "@/components/companies/company-form-dialog"
import { CompanyCombobox } from "@/components/ui/company-combobox"
import { PersonCombobox, type PersonOption } from "@/components/ui/person-combobox"

export interface ProjectFormValues {
  projectName: string
  companyId: string
  pmOwnerId?: string
  notes?: string
}

interface ProjectFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  companies: Array<{ id: string; name: string }>
  people: Array<PersonOption>
  initialValues?: ProjectFormValues
  onSubmit: (values: ProjectFormValues) => Promise<void> | void
  onAddCompany?: (company: Omit<Company, "id" | "createdAt" | "updatedAt">) => Promise<Company> | Company
}

const EMPTY_FORM: ProjectFormValues = {
  projectName: "",
  companyId: "",
  pmOwnerId: "",
  notes: "",
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  companies,
  people,
  initialValues,
  onSubmit,
  onAddCompany,
}: ProjectFormDialogProps) {
  const { toast } = useToast()
  const [values, setValues] = useState<ProjectFormValues>(initialValues ?? EMPTY_FORM)
  const [companyDialogOpen, setCompanyDialogOpen] = useState(false)
  const [companyOptions, setCompanyOptions] = useState(companies)

  useEffect(() => {
    if (open) {
      setValues(initialValues ?? EMPTY_FORM)
    }
  }, [open, initialValues])

  useEffect(() => {
    setCompanyOptions(companies)
  }, [companies])

  const pmOptions = useMemo(() => people.filter((person) => person.role === "PM"), [people])

  const handleCompanyCreate = async (payload: CompanyFormValues) => {
    if (!onAddCompany) {
      toast({
        title: "회사 추가 불가",
        description: "회사 추가 기능이 비활성화되어 있습니다.",
        variant: "destructive",
      })
      return
    }

    const companyPayload: Omit<Company, "id" | "createdAt" | "updatedAt"> = {
      name: payload.name,
      businessRegistrationNumber: payload.businessRegistrationNumber,
      notes: payload.notes,
      contacts: payload.contacts.map((contact, idx) => ({
        id: contact.id ?? crypto.randomUUID(),
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        role: contact.role,
        isPrimary: contact.isPrimary ?? idx === 0,
      })),
    }

    try {
      const created = await onAddCompany(companyPayload)
      setCompanyOptions((prev) => [...prev, { id: created.id, name: created.name }])
      setValues((prev) => ({ ...prev, companyId: created.id }))
      toast({
        title: "회사 추가 완료",
        description: `${created.name}이(가) 추가되었습니다.`,
      })
      setCompanyDialogOpen(false)
    } catch (error) {
      toast({
        title: "회사 추가 실패",
        description: error instanceof Error ? error.message : "회사를 추가하지 못했습니다.",
        variant: "destructive",
      })
    }
  }

  const handleSubmit: React.FormEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault()
    console.log("📌 handleSubmit called with values:", values)

    if (!values.projectName.trim() || !values.companyId) {
      console.log("📌 Validation failed - missing required fields")
      toast({
        title: "입력값을 확인해주세요",
        description: "프로젝트명과 회사를 모두 선택해야 합니다.",
        variant: "destructive",
      })
      return
    }

    const payload = {
      projectName: values.projectName.trim(),
      companyId: values.companyId,
      pmOwnerId: values.pmOwnerId || undefined,
      notes: values.notes?.trim() || undefined,
    }
    console.log("📌 Project payload:", payload)

    try {
      console.log("📌 Calling onSubmit...")
      await onSubmit(payload)
      console.log("📌 onSubmit completed successfully")
      setValues(EMPTY_FORM)
      onOpenChange(false) // Close dialog only on success
      toast({
        title: "프로젝트 생성 완료",
        description: "프로젝트가 성공적으로 생성되었습니다.",
      })
    } catch (error) {
      console.log("📌 onSubmit failed:", error)

      let errorMessage = "프로젝트 저장 중 오류가 발생했습니다."
      if (error instanceof Error) {
        // Check for common error patterns and provide user-friendly messages
        if (error.message.includes("네트워크")) {
          errorMessage = "네트워크 연결을 확인해주세요."
        } else if (error.message.includes("권한") || error.message.includes("permission")) {
          errorMessage = "프로젝트 생성 권한이 없습니다."
        } else if (error.message.includes("validation") || error.message.includes("입력값")) {
          errorMessage = "입력값을 다시 확인해주세요."
        } else {
          errorMessage = error.message
        }
      }

      toast({
        title: "저장 실패",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setValues(initialValues ?? EMPTY_FORM)
          }
          onOpenChange(next)
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{initialValues ? "프로젝트 수정" : "신규 프로젝트 등록"}</DialogTitle>
            <DialogDescription>프로젝트 기본 정보를 입력해주세요.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="projectName">프로젝트명 *</Label>
              <Input
                id="projectName"
                value={values.projectName}
                onChange={(event) => setValues((prev) => ({ ...prev, projectName: event.target.value }))}
                placeholder="예: 신규 LMS 구축"
              />
            </div>

            <div className="space-y-2">
              <Label>회사 *</Label>
              <div className="flex gap-2">
                <CompanyCombobox
                  value={values.companyId}
                  onValueChange={(nextCompanyId) => setValues((prev) => ({ ...prev, companyId: nextCompanyId }))}
                  placeholder="회사 검색 및 선택"
                  className="flex-1"
                />
                <Button type="button" variant="outline" size="icon" onClick={() => setCompanyDialogOpen(true)}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>PM 담당자</Label>
              <PersonCombobox
                value={values.pmOwnerId}
                people={pmOptions}
                onValueChange={(pmOwnerId) => setValues((prev) => ({ ...prev, pmOwnerId }))}
                placeholder="PM 선택 (선택사항)"
                emptyText="등록된 PM이 없습니다."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">비고</Label>
              <Textarea
                id="notes"
                value={values.notes}
                onChange={(event) => setValues((prev) => ({ ...prev, notes: event.target.value }))}
                rows={3}
                placeholder="특이사항이나 참고 내용을 기록하세요."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                취소
              </Button>
              <Button type="submit">{initialValues ? "저장" : "등록"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <CompanyFormDialog
        open={companyDialogOpen}
        onOpenChange={setCompanyDialogOpen}
        onSubmit={handleCompanyCreate}
        existingNames={companyOptions.map((company) => company.name)}
      />
    </>
  )
}
