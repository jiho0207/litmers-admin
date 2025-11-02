"use client"

import type React from "react"

import { useState } from "react"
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
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import type { Company, Contact } from "@/lib/types"
import { Plus, Trash2 } from "lucide-react"

interface CompanyFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (company: Omit<Company, "id" | "createdAt" | "updatedAt">) => void
}

export function CompanyFormDialog({ open, onOpenChange, onSubmit }: CompanyFormDialogProps) {
  const { toast } = useToast()
  const [formData, setFormData] = useState({
    name: "",
    businessRegistrationNumber: "",
    notes: "",
  })
  const [contacts, setContacts] = useState<Omit<Contact, "id">[]>([{ name: "", phone: "", email: "", isPrimary: true }])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name || contacts.length === 0 || !contacts[0].name) {
      toast({
        title: "입력 오류",
        description: "회사명과 최소 1명의 담당자 정보를 입력해주세요.",
        variant: "destructive",
      })
      return
    }

    const contactsWithIds: Contact[] = contacts.map((c, i) => ({
      ...c,
      id: `contact-${Date.now()}-${i}`,
    }))

    onSubmit({
      name: formData.name,
      businessRegistrationNumber: formData.businessRegistrationNumber || undefined,
      notes: formData.notes || undefined,
      contacts: contactsWithIds,
    })

    // Reset form
    setFormData({
      name: "",
      businessRegistrationNumber: "",
      notes: "",
    })
    setContacts([{ name: "", phone: "", email: "", isPrimary: true }])
    onOpenChange(false)
  }

  const addContact = () => {
    setContacts([...contacts, { name: "", phone: "", email: "", isPrimary: false }])
  }

  const removeContact = (index: number) => {
    setContacts(contacts.filter((_, i) => i !== index))
  }

  const updateContact = (index: number, field: keyof Omit<Contact, "id">, value: any) => {
    const updated = [...contacts]
    if (field === "isPrimary" && value === true) {
      // Only one primary contact
      updated.forEach((c, i) => {
        c.isPrimary = i === index
      })
    } else {
      updated[index] = { ...updated[index], [field]: value }
    }
    setContacts(updated)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>회사 추가</DialogTitle>
          <DialogDescription>새로운 회사 정보를 입력하세요.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label htmlFor="name">회사명 *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="회사명 입력"
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="businessRegistrationNumber">사업자등록번호</Label>
              <Input
                id="businessRegistrationNumber"
                value={formData.businessRegistrationNumber}
                onChange={(e) => setFormData({ ...formData, businessRegistrationNumber: e.target.value })}
                placeholder="000-00-00000"
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="notes">메모</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="메모 입력"
                rows={3}
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label>담당자 정보 *</Label>
              <div className="space-y-3">
                {contacts.map((contact, index) => (
                  <div key={index} className="rounded-lg border border-border p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={contact.isPrimary}
                          onCheckedChange={(checked) => updateContact(index, "isPrimary", checked)}
                        />
                        <Label className="text-sm">주 담당자</Label>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeContact(index)}
                        disabled={contacts.length === 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        placeholder="이름 *"
                        value={contact.name}
                        onChange={(e) => updateContact(index, "name", e.target.value)}
                      />
                      <Input
                        placeholder="전화번호"
                        value={contact.phone || ""}
                        onChange={(e) => updateContact(index, "phone", e.target.value)}
                      />
                      <Input
                        placeholder="이메일"
                        type="email"
                        value={contact.email || ""}
                        onChange={(e) => updateContact(index, "email", e.target.value)}
                        className="col-span-2"
                      />
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={addContact} className="gap-2 bg-transparent">
                  <Plus className="h-4 w-4" />
                  담당자 추가
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit">등록</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
