"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import type { PersonRole } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export interface PersonOption {
  id: string
  name: string
  role?: PersonRole | string
}

interface PersonComboboxProps {
  value?: string
  people: PersonOption[]
  onValueChange: (value: string) => void
  placeholder?: string
  className?: string
  filterRoles?: PersonRole[]
  emptyText?: string
}

export function PersonCombobox({
  value = "",
  people,
  onValueChange,
  placeholder = "담당자 선택",
  className,
  filterRoles,
  emptyText = "담당자를 찾을 수 없습니다.",
}: PersonComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")

  const filtered = React.useMemo(() => {
    const roleFiltered = filterRoles?.length ? people.filter((person) => person.role && filterRoles.includes(person.role as PersonRole)) : people
    if (!search) {
      return roleFiltered
    }
    const lowered = search.toLowerCase()
    return roleFiltered.filter((person) => person.name.toLowerCase().includes(lowered))
  }, [people, filterRoles, search])

  const selected = people.find((person) => person.id === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className={cn("justify-between", className)}>
          {selected ? selected.name : placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0">
        <Command>
          <CommandInput placeholder="이름 검색..." value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {filtered.map((person) => (
                <CommandItem
                  key={person.id}
                  value={person.name}
                  onSelect={() => {
                    onValueChange(person.id)
                    setOpen(false)
                    setSearch("")
                  }}
                >
                  <Check className={cn("mr-2 h-4 w-4", value === person.id ? "opacity-100" : "opacity-0")} />
                  <span className="flex-1">{person.name}</span>
                  {person.role && <span className="text-xs text-muted-foreground">{person.role}</span>}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}


