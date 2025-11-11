"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Trash2 } from "lucide-react"

export interface ContactInput {
  id?: string
  name: string
  phone?: string
  email?: string
  isPrimary: boolean
}

interface ContactFormProps {
  index: number
  contact: ContactInput
  onChange: (contact: ContactInput) => void
  onRemove?: () => void
  disableRemove?: boolean
  onPrimaryToggle?: (index: number) => void
}

export function ContactForm({
  index,
  contact,
  onChange,
  onRemove,
  disableRemove,
  onPrimaryToggle,
}: ContactFormProps) {
  return (
    <div className="rounded-lg border border-border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Switch
            checked={contact.isPrimary}
            onCheckedChange={(checked) => {
              onChange({ ...contact, isPrimary: checked })
              onPrimaryToggle?.(index)
            }}
          />
          <Label className="text-sm">주 담당자</Label>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          disabled={disableRemove}
          aria-label="담당자 삭제"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2 space-y-2">
          <Label>이름 *</Label>
          <Input
            value={contact.name}
            onChange={(event) => onChange({ ...contact, name: event.target.value })}
            placeholder="담당자 이름"
            required
          />
        </div>
        <div className="space-y-2">
          <Label>전화번호</Label>
          <Input
            value={contact.phone ?? ""}
            onChange={(event) => onChange({ ...contact, phone: event.target.value })}
            placeholder="010-0000-0000"
          />
        </div>
        <div className="space-y-2">
          <Label>이메일</Label>
          <Input
            type="email"
            value={contact.email ?? ""}
            onChange={(event) => onChange({ ...contact, email: event.target.value })}
            placeholder="example@company.com"
          />
        </div>
      </div>
    </div>
  )
}
