"use client"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ProjectCombobox } from "@/components/ui/project-combobox"
import { CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { ko } from "date-fns/locale"
import type { Project, Person } from "@/lib/types"

interface DashboardFiltersProps {
  projects: Project[]
  people: Person[]
  dateRange: { from: Date; to: Date }
  selectedProjects: string[]
  selectedStatus: string
  selectedPM: string
  onDateRangeChange: (range: { from: Date; to: Date }) => void
  onProjectsChange: (projectIds: string[]) => void
  onStatusChange: (status: string) => void
  onPMChange: (pmId: string) => void
}

export function DashboardFilters({
  projects,
  people,
  dateRange,
  selectedProjects,
  selectedStatus,
  selectedPM,
  onDateRangeChange,
  onProjectsChange,
  onStatusChange,
  onPMChange,
}: DashboardFiltersProps) {
  const pms = people.filter((p) => p.role === "PM")

  const setPreset = (preset: string) => {
    const today = new Date()
    let from: Date
    let to: Date = today

    switch (preset) {
      case "this-month":
        from = new Date(today.getFullYear(), today.getMonth(), 1)
        to = new Date(today.getFullYear(), today.getMonth() + 1, 0)
        break
      case "last-month":
        from = new Date(today.getFullYear(), today.getMonth() - 1, 1)
        to = new Date(today.getFullYear(), today.getMonth(), 0)
        break
      case "quarter":
        const quarter = Math.floor(today.getMonth() / 3)
        from = new Date(today.getFullYear(), quarter * 3, 1)
        to = new Date(today.getFullYear(), quarter * 3 + 3, 0)
        break
      case "year":
        from = new Date(today.getFullYear(), 0, 1)
        to = new Date(today.getFullYear(), 11, 31)
        break
      default:
        from = today
    }

    onDateRangeChange({ from, to })
  }

  return (
    <div className="flex flex-wrap items-center gap-3 p-4 bg-card border rounded-2xl shadow-sm">
      {/* Date Range Presets */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground">기간:</span>
        <div className="flex gap-1">
          <Button variant="outline" size="sm" onClick={() => setPreset("this-month")}>
            이번달
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPreset("last-month")}>
            지난달
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPreset("quarter")}>
            분기
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPreset("year")}>
            연간
          </Button>
        </div>
      </div>

      {/* Custom Date Range */}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2 bg-transparent">
            <CalendarIcon className="h-4 w-4" />
            {format(dateRange.from, "yyyy.MM.dd", { locale: ko })} -{" "}
            {format(dateRange.to, "yyyy.MM.dd", { locale: ko })}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            selected={{ from: dateRange.from, to: dateRange.to }}
            onSelect={(range) => {
              if (range?.from && range?.to) {
                onDateRangeChange({ from: range.from, to: range.to })
              }
            }}
            numberOfMonths={2}
          />
        </PopoverContent>
      </Popover>

      {/* Project Filter */}
      <ProjectCombobox
        projects={[{ id: "all", name: "전체 프로젝트" }, ...projects.map((p) => ({ id: p.id, name: p.name }))]}
        value={selectedProjects[0] || "all"}
        onValueChange={(v) => onProjectsChange(v === "all" ? [] : [v])}
        placeholder="프로젝트 선택"
        className="w-[180px] h-9"
      />

      {/* Status Filter */}
      <Select value={selectedStatus} onValueChange={onStatusChange}>
        <SelectTrigger className="w-[140px] h-9">
          <SelectValue placeholder="상태 선택" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">전체 상태</SelectItem>
          <SelectItem value="계획">계획</SelectItem>
          <SelectItem value="진행">진행</SelectItem>
          <SelectItem value="완료">완료</SelectItem>
          <SelectItem value="보류">보류</SelectItem>
        </SelectContent>
      </Select>

      {/* PM Filter */}
      <Select value={selectedPM} onValueChange={onPMChange}>
        <SelectTrigger className="w-[140px] h-9">
          <SelectValue placeholder="PM 선택" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">전체 PM</SelectItem>
          {pms.map((pm) => (
            <SelectItem key={pm.id} value={pm.id}>
              {pm.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Reset Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setPreset("this-month")
          onProjectsChange([])
          onStatusChange("all")
          onPMChange("all")
        }}
      >
        초기화
      </Button>
    </div>
  )
}
