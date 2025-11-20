"use client"

import { Button } from "@/components/ui/button"
import { ContactForm, type ContactInput } from "@/components/companies/contact-form"
import { Plus } from "lucide-react"

interface ContactListProps {
  contacts: ContactInput[]
  onAdd: () => void
  onRemove: (index: number) => void
  onChange: (index: number, contact: ContactInput) => void
}

export function ContactList({ contacts, onAdd, onRemove, onChange }: ContactListProps) {
  const ensureSinglePrimary = (index: number) => {
    if (!contacts[index].isPrimary) return
    contacts.forEach((contact, idx) => {
      if (idx !== index && contact.isPrimary) {
        onChange(idx, { ...contact, isPrimary: false })
      }
    })
  }

  return (
    <div className="space-y-3">
      {contacts.map((contact, index) => (
        <ContactForm
          key={contact.id ? `${contact.id}-${index}` : `contact-${index}`}
          index={index}
          contact={contact}
          onChange={(updated) => {
            onChange(index, updated)
            if (updated.isPrimary) {
              ensureSinglePrimary(index)
            }
          }}
          onRemove={() => onRemove(index)}
          disableRemove={contacts.length === 1}
          onPrimaryToggle={ensureSinglePrimary}
        />
      ))}

      <Button type="button" variant="outline" size="sm" onClick={onAdd} className="gap-2 bg-transparent">
        <Plus className="h-4 w-4" />
        담당자 추가
      </Button>
    </div>
  )
}
