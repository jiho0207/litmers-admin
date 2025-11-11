"use client"

import { useEffect, useMemo, useState } from "react"
import { z } from "zod"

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
import { useToast } from "@/hooks/use-toast"
import type { Company } from "@/lib/types"
import { ContactList, type ContactInput } from "@/components/companies/contact-list"
import { companySchema } from "@/lib/validators/company"
import { useCompanies } from "@/lib/hooks/api/use-companies"
import { useDebounce } from "@/hooks/use-debounce"
import { checkDuplicateBusinessRegistration } from "@/lib/utils/duplicate-detection"

export type CompanyFormValues = z.infer<typeof companySchema>

interface CompanyFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  company?: Company | null
  existingNames?: string[]
  onSubmit?: (values: CompanyFormValues) => Promise<void> | void
}

const buildEmptyContact = (isPrimary = true): ContactInput => ({
  name: "",
  phone: "",
  email: "",
  isPrimary,
})

export function CompanyFormDialog({
  open,
  onOpenChange,
  company = null,
  existingNames = [],
  onSubmit,
}: CompanyFormDialogProps) {
  const { toast } = useToast()
  const useExternalHandler = typeof onSubmit === "function"
  const { createCompany, updateCompany, createStatus, updateStatus } = useCompanies({ enabled: !useExternalHandler })
  const isEditMode = Boolean(company)

  const [formData, setFormData] = useState({
    name: "",
    businessRegistrationNumber: "",
    address: "",
    website: "",
    notes: "",
  })

  const [contacts, setContacts] = useState<ContactInput[]>([buildEmptyContact()])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [businessRegistrationWarning, setBusinessRegistrationWarning] = useState<string | null>(null)
  const [checkingRegistration, setCheckingRegistration] = useState(false)
  const debouncedRegistrationNumber = useDebounce(formData.businessRegistrationNumber, 400)
  const [externalSubmitting, setExternalSubmitting] = useState(false)

  useEffect(() => {
    if (!open) {
      setErrorMessage(null)
      setBusinessRegistrationWarning(null)
    }
  }, [open])

  useEffect(() => {
    if (company && open) {
      setFormData({
        name: company.name,
        businessRegistrationNumber: company.businessRegistrationNumber ?? "",
        address: company.address ?? "",
        website: company.website ?? "",
        notes: company.notes ?? "",
      })
      setContacts(
        company.contacts.length
          ? company.contacts.map((contact) => ({
              id: contact.id,
              name: contact.name,
              phone: contact.phone ?? "",
              email: contact.email ?? "",
              isPrimary: contact.isPrimary,
            }))
          : [buildEmptyContact()],
      )
    } else if (open) {
      resetForm()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company, open])

  const duplicateWarning = useMemo(() => {
    const normalized = formData.name.trim().toLowerCase()
    if (!normalized) return null
    return existingNames.some(
      (name) => name.trim().toLowerCase() === normalized && name.trim() !== (company?.name ?? "").trim(),
    )
  }, [existingNames, formData.name, company?.name])

  const isSubmitting = useExternalHandler
    ? externalSubmitting
    : isEditMode
      ? updateStatus === "pending"
      : createStatus === "pending"

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)

    try {
      const payload: CompanyFormValues = companySchema.parse({
        name: formData.name.trim(),
        businessRegistrationNumber: formData.businessRegistrationNumber.trim() || undefined,
        address: formData.address.trim() || undefined,
        website: formData.website.trim() || undefined,
        notes: formData.notes.trim() || undefined,
        contacts: contacts.map((contact, index) => ({
          id: contact.id,
          name: contact.name.trim(),
          phone: contact.phone?.trim() || undefined,
          email: contact.email?.trim() || undefined,
          isPrimary: contact.isPrimary ?? index === 0,
        })),
      })

      if (useExternalHandler && onSubmit) {
        setExternalSubmitting(true)
        await Promise.resolve(onSubmit(payload))
      } else if (isEditMode && company) {
        await updateCompany({ id: company.id, updates: payload })
        toast({ title: "회사 정보가 업데이트되었습니다." })
      } else {
        await createCompany(payload)
        toast({ title: "새로운 회사가 등록되었습니다." })
      }

      onOpenChange(false)
      if (!isEditMode && !useExternalHandler) {
        resetForm()
      }
    } catch (error) {
      if (useExternalHandler) {
        setErrorMessage(error instanceof Error ? error.message : "요청을 처리하지 못했습니다.")
        return
      }
      if (error instanceof z.ZodError) {
        setErrorMessage(error.issues[0]?.message ?? "입력값을 확인해주세요.")
      } else {
        setErrorMessage(error instanceof Error ? error.message : "요청을 처리하지 못했습니다.")
      }
    } finally {
      if (useExternalHandler) {
        setExternalSubmitting(false)
      }
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      businessRegistrationNumber: "",
      address: "",
      website: "",
      notes: "",
    })
    setContacts([buildEmptyContact()])
  }

  const handleContactChange = (index: number, updated: ContactInput) => {
    setContacts((prev) => {
      const next = [...prev]
      next[index] = updated
      if (updated.isPrimary) {
        return next.map((contact, idx) => ({
          ...contact,
          isPrimary: idx === index,
        }))
      }
      if (!next.some((contact) => contact.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true }
      }
      return next
    })
  }

  const handleRemoveContact = (index: number) => {
    setContacts((prev) => {
      if (prev.length === 1) return prev
      const next = prev.filter((_, idx) => idx !== index)
      if (!next.some((contact) => contact.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true }
      }
      return next
    })
  }

  const handleAddContact = () => {
    setContacts((prev) => [...prev, buildEmptyContact(prev.length === 0)])
  }

  useEffect(() => {
    let cancelled = false

    const checkDuplicate = async () => {
      const value = debouncedRegistrationNumber.trim()

      if (!value) {
        setBusinessRegistrationWarning(null)
        setCheckingRegistration(false)
        return
      }

      setCheckingRegistration(true)
      try {
        const duplicate = await checkDuplicateBusinessRegistration(value)
        if (cancelled) return

        if (duplicate && (!isEditMode || duplicate.id !== company?.id)) {
          setBusinessRegistrationWarning(`동일한 사업자등록번호가 이미 존재합니다: ${duplicate.name}`)
        } else {
          setBusinessRegistrationWarning(null)
        }
      } catch (error) {
        if (!cancelled) {
          setBusinessRegistrationWarning(error instanceof Error ? error.message : "중복 확인에 실패했습니다.")
        }
      } finally {
        if (!cancelled) {
          setCheckingRegistration(false)
        }
      }
    }

    void checkDuplicate()

    return () => {
      cancelled = true
    }
  }, [debouncedRegistrationNumber, isEditMode, company?.id])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "회사 정보 수정" : "회사 추가"}</DialogTitle>
          <DialogDescription>{isEditMode ? "회사 정보를 수정합니다." : "새로운 회사 정보를 입력하세요."}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label htmlFor="name">회사명 *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                placeholder="회사명 입력"
              />
              {duplicateWarning && (
                <p className="text-sm text-amber-600">동일한 회사명이 이미 존재합니다. 다시 한 번 확인해주세요.</p>
              )}
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="businessRegistrationNumber">사업자등록번호</Label>
              <Input
                id="businessRegistrationNumber"
                value={formData.businessRegistrationNumber}
                onChange={(event) => setFormData({ ...formData, businessRegistrationNumber: event.target.value })}
                placeholder="000-00-00000"
                aria-invalid={businessRegistrationWarning ? "true" : "false"}
              />
              {checkingRegistration && (
                <p className="text-xs text-muted-foreground">중복 여부를 확인하는 중입니다...</p>
              )}
              {businessRegistrationWarning && (
                <p className="text-sm text-destructive">{businessRegistrationWarning}</p>
              )}
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="address">주소</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(event) => setFormData({ ...formData, address: event.target.value })}
                placeholder="회사 주소 입력"
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="website">웹사이트</Label>
              <Input
                id="website"
                type="url"
                value={formData.website}
                onChange={(event) => setFormData({ ...formData, website: event.target.value })}
                placeholder="https://example.com"
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="notes">특이사항</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(event) => setFormData({ ...formData, notes: event.target.value })}
                placeholder="메모 입력"
                rows={3}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>담당자 정보 *</Label>
            <ContactList contacts={contacts} onAdd={handleAddContact} onRemove={handleRemoveContact} onChange={handleContactChange} />
          </div>

          {errorMessage && <p className="text-sm text-destructive">{errorMessage}</p>}

          <DialogFooter className="gap-2 sm:space-x-2 sm:flex-row">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              취소
            </Button>
            <Button type="submit" disabled={isSubmitting || Boolean(businessRegistrationWarning)}>
              {isSubmitting ? "처리 중..." : isEditMode ? "수정" : "등록"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
