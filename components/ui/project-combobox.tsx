"use client"

import * as React from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

interface ProjectComboboxProps {
  projects: Array<{ id: string; name: string }>
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  className?: string
}

export function ProjectCombobox({
  projects,
  value,
  onValueChange,
  placeholder = "프로젝트 선택",
  className,
}: ProjectComboboxProps) {
  const [open, setOpen] = React.useState(false)

  const selectedProject = projects.find((project) => project.id === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className={cn("justify-between", className)}>
          {selectedProject ? selectedProject.name : placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0">
        <Command>
          <CommandInput placeholder="프로젝트 검색..." />
          <CommandList>
            <CommandEmpty>프로젝트를 찾을 수 없습니다.</CommandEmpty>
            <CommandGroup>
              {projects.map((project) => (
                <CommandItem
                  key={project.id}
                  value={project.name}
                  onSelect={() => {
                    onValueChange(project.id)
                    setOpen(false)
                  }}
                >
                  <Check className={cn("mr-2 h-4 w-4", value === project.id ? "opacity-100" : "opacity-0")} />
                  {project.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
