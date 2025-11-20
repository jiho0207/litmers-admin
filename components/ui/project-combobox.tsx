"use client"

import * as React from "react"
import { Check, ChevronsUpDown, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useProjectsQuery } from "@/lib/hooks/api/use-projects"
import { useDebounce } from "@/hooks/use-debounce"

interface ProjectComboboxProps {
  value: string
  onValueChange: (value: { id: string; name: string } | string) => void // Support both formats for backward compatibility
  placeholder?: string
  className?: string
  projects?: Array<{ id: string; name: string }> // Optional: if provided, use these instead of fetching
}

export function ProjectCombobox({
  value,
  onValueChange,
  placeholder = "프로젝트 선택",
  className,
  projects: providedProjects,
}: ProjectComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const debouncedSearch = useDebounce(searchQuery, 300)

  // Always call hook (React rules), but conditionally enable it
  // Fetch when combobox is open OR when there's a selected value (to show selected project name)
  const { data: projectsData = [], isPending } = useProjectsQuery({
    search: debouncedSearch,
    enabled: (open || !!value) && !providedProjects, // Fetch when open OR when value is set
    simplified: true, // Use simplified format for combobox
  }) as { data: Array<{ id: string; name: string }>; isPending: boolean }

  // Use provided projects if available, otherwise use fetched data
  const projects = providedProjects || (projectsData as Array<{ id: string; name: string }>)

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
        <Command shouldFilter={providedProjects ? undefined : false}>
          <CommandInput
            placeholder="프로젝트 검색..."
            value={searchQuery}
            onValueChange={setSearchQuery}
          />
          <CommandList>
            {isPending && !providedProjects ? (
              <div className="flex items-center justify-center p-4">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : (
              <>
                <CommandEmpty>프로젝트를 찾을 수 없습니다.</CommandEmpty>
                <CommandGroup>
                  {projects.map((project) => (
                    <CommandItem
                      key={project.id}
                      value={project.name}
                      onSelect={() => {
                        // Support both callback formats for backward compatibility
                        if (providedProjects) {
                          // If projects are provided, use old format (just id)
                          onValueChange(project.id as any)
                        } else {
                          // If fetching from API, use new format (object)
                          onValueChange({ id: project.id, name: project.name })
                        }
                        setOpen(false)
                        setSearchQuery("")
                      }}
                    >
                      <Check className={cn("mr-2 h-4 w-4", value === project.id ? "opacity-100" : "opacity-0")} />
                      {project.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
