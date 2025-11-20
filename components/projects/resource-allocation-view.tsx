"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "date-fns"
import { CalendarIcon, Filter, Search, SlidersHorizontal, Table, GitBranch, Calendar as CalendarIcon2, FolderKanban, Users, AlertTriangle, TrendingUp } from "lucide-react"

import { KPICard } from "@/components/dashboard/kpi-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDebounce } from "@/hooks/use-debounce"
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts"
import type {
  ContractType,
  Person,
  PersonRole,
  Project,
  ResourceFilterPreferences,
  ResourceStatusFilter,
  Settings,
  TimeEntry,
  WorkItem,
} from "@/lib/types"
import { DEFAULT_RESOURCE_FILTERS } from "@/lib/types"

interface ResourceAllocationViewProps {
  projects: Project[]
  people: Person[]
  settings?: Settings | null
  timeEntries?: TimeEntry[]
  onSaveFilters?: (filters: ResourceFilterPreferences) => Promise<void>
}

const STATUS_LABELS: Record<ResourceStatusFilter, string> = {
  overloaded: "Overloaded (>100%)",
  optimal: "Optimal (70-100%)",
  available: "Available (<70%)",
  unassigned: "Unassigned",
}

const CONTRACT_LABELS: Record<ContractType, string> = {
  정규직: "정규직",
  계약직: "계약직",
  프리랜서: "프리랜서",
}

type AssignedItem = WorkItem & { projectName: string }

type ResourceViewMode = "table" | "timeline" | "calendar" | "projects" | "roles" | "alerts" | "forecast"

export function ResourceAllocationView({
  projects,
  people,
  settings,
  timeEntries = [],
  onSaveFilters,
}: ResourceAllocationViewProps) {
  const [viewMode, setViewMode] = useState<ResourceViewMode>("table")
  const [timeRange, setTimeRange] = useState<"week" | "month">("month")
  const [filters, setFilters] = useState<ResourceFilterPreferences>(cloneFilterSettings(settings?.resourceFilters))
  const [persistReady, setPersistReady] = useState(false)
  const syncingFiltersRef = useRef(true)
  const lastSavedFiltersRef = useRef<string>("")

  const debouncedFilters = useDebounce(filters, 600)

  useEffect(() => {
    syncingFiltersRef.current = true
    const newFilters = cloneFilterSettings(settings?.resourceFilters)
    setFilters(newFilters)
    lastSavedFiltersRef.current = JSON.stringify(newFilters)
    setPersistReady(true)
  }, [JSON.stringify(settings?.resourceFilters ?? DEFAULT_RESOURCE_FILTERS)])

  useEffect(() => {
    if (!onSaveFilters || !persistReady) return
    if (syncingFiltersRef.current) {
      syncingFiltersRef.current = false
      return
    }
    
    // Only save if filters actually changed
    const currentFiltersStr = JSON.stringify(debouncedFilters)
    if (currentFiltersStr === lastSavedFiltersRef.current) {
      return
    }
    
    lastSavedFiltersRef.current = currentFiltersStr
    onSaveFilters(debouncedFilters).catch((error) => {
      console.error("[ResourceAllocationView] Failed to persist filters", error)
      // Revert on error
      lastSavedFiltersRef.current = JSON.stringify(cloneFilterSettings(settings?.resourceFilters))
    })
  }, [debouncedFilters, onSaveFilters, persistReady, settings?.resourceFilters])

  const resolvedRange = useMemo(() => resolveDateRange(filters), [filters])

  const personWorkItems = useMemo(() => mapPersonWorkItems(projects), [projects])

  const personMetrics = useMemo(
    () => buildPersonMetrics(people, personWorkItems, resolvedRange),
    [people, personWorkItems, resolvedRange],
  )

  const visiblePeople = useMemo(
    () => filterPeople(people, filters, personMetrics),
    [people, filters, personMetrics],
  )

  const contractBreakdown = useMemo(() => buildContractBreakdown(people), [people])
  const totalActivePeople = useMemo(() => people.filter((person) => person.active).length, [people])
  const momChange = useMemo(() => calculateMonthOverMonthChange(people), [people])
  const kpiMetrics = useMemo(
    () => buildKpis(personMetrics, people, timeEntries, settings, personWorkItems),
    [personMetrics, people, timeEntries, settings, personWorkItems],
  )

  const { from: tableStart, to: tableEnd } = useMemo(() => computeTableRange(resolvedRange, timeRange), [resolvedRange, timeRange])
  const dateRangeDates = useMemo(() => generateDateRange(tableStart, tableEnd), [tableStart, tableEnd])

  const statusCounts = useMemo(() => summarizeStatuses(personMetrics), [personMetrics])

  return (
    <div className="space-y-6">
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">Time Range</Label>
            <div className="flex gap-1">
              <Button
                variant={timeRange === "week" ? "default" : "outline"}
                size="sm"
                onClick={() => setTimeRange("week")}
              >
                Week
              </Button>
              <Button
                variant={timeRange === "month" ? "default" : "outline"}
                size="sm"
                onClick={() => setTimeRange("month")}
              >
                Month
              </Button>
            </div>
          </div>
          <DatePresetSelect filters={filters} onChange={setFilters} />
          <MultiSelectFilter
            label="Roles"
            emptyLabel="All roles"
            options={getUniqueRoles(people)}
            values={filters.roles}
            onChange={(roles) => setFilters((prev) => ({ ...prev, roles: roles as PersonRole[] }))}
          />
          <MultiSelectFilter
            label="Contract"
            emptyLabel="All contracts"
            options={["정규직", "계약직", "프리랜서"]}
            values={filters.contractTypes}
            onChange={(contractTypes) => setFilters((prev) => ({ ...prev, contractTypes: contractTypes as ContractType[] }))}
          />
          <MultiSelectFilter
            label="Status"
            emptyLabel="All statuses"
            options={Object.keys(STATUS_LABELS)}
            optionLabels={STATUS_LABELS}
            values={filters.statuses}
            onChange={(statuses) => setFilters((prev) => ({ ...prev, statuses: statuses as ResourceStatusFilter[] }))}
          />
          <Input
            placeholder="Search by name or skill"
            value={filters.search}
            onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
            className="w-[200px]"
          />
          <Button variant="ghost" size="sm" className="ml-auto gap-2 text-muted-foreground" onClick={() => setFilters(cloneFilterSettings())}>
            <SlidersHorizontal className="h-4 w-4" />
            Reset Filters
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KPICard
          title="Total People"
          value={totalActivePeople}
          icon={Filter}
          description={`${contractBreakdown.정규직} 정규직 · ${contractBreakdown.계약직} 계약직 · ${contractBreakdown.프리랜서} 프리랜서`}
          trend={{ value: momChange, isPositive: momChange >= 0, label: "MoM change" }}
        />
        <KPICard
          title="Average Availability"
          value={<span className={availabilityColor(kpiMetrics.averageAvailability)}>{kpiMetrics.averageAvailability.toFixed(1)}%</span>}
          icon={CalendarIcon}
          description="Team-wide availability"
        />
        <KPICard
          title="Assignment Rate"
          value={`${kpiMetrics.assignmentRate.toFixed(1)}%`}
          icon={Search}
          description={`${kpiMetrics.assignedCount} assigned / ${totalActivePeople} people`}
        />
        <KPICard
          title="Weekly Work Hours"
          value={`${kpiMetrics.totalExpectedHours.toFixed(1)}h`}
          icon={CalendarIcon}
          description={`Actual ${kpiMetrics.totalActualHours.toFixed(1)}h`}
        />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {Object.entries(statusCounts).map(([status, count]) => (
            <Badge key={status} variant="outline" className="gap-2">
              {STATUS_LABELS[status as ResourceStatusFilter]} <span className="font-semibold text-foreground">{count}</span>
            </Badge>
          ))}
        </div>
      </Card>

      <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as ResourceViewMode)} className="space-y-4">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="table">
            <Table className="h-4 w-4 mr-2" />
            Table
          </TabsTrigger>
          <TabsTrigger value="timeline">
            <GitBranch className="h-4 w-4 mr-2" />
            Timeline
          </TabsTrigger>
          <TabsTrigger value="calendar">
            <CalendarIcon2 className="h-4 w-4 mr-2" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="projects">
            <FolderKanban className="h-4 w-4 mr-2" />
            Projects
          </TabsTrigger>
          <TabsTrigger value="roles">
            <Users className="h-4 w-4 mr-2" />
            Roles
          </TabsTrigger>
          <TabsTrigger value="alerts">
            <AlertTriangle className="h-4 w-4 mr-2" />
            Alerts
          </TabsTrigger>
          <TabsTrigger value="forecast">
            <TrendingUp className="h-4 w-4 mr-2" />
            Forecast
          </TabsTrigger>
        </TabsList>

        <TabsContent value="table">
      <Card className="p-4">
        <div className="overflow-x-auto">
              <table className="border-collapse text-xs" style={{ minWidth: `${(3 + visiblePeople.length) * 200}px` }}>
            <thead className="sticky top-0 bg-background z-10">
              <tr className="border-b">
                <th className="p-2 text-left font-medium border-r bg-muted w-[200px]">Date</th>
                <th className="p-2 text-center font-medium border-r bg-muted w-[200px]">Capacity</th>
                <th className="p-2 text-center font-medium border-r bg-muted w-[200px]">Planned</th>
                {visiblePeople.map((person) => (
                  <th key={person.id} className="p-2 text-center font-medium border-r bg-muted w-[200px]">
                    <div className="truncate" title={person.name}>
                      {person.name}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dateRangeDates.map((date) => {
                const dateKey = format(date, "yyyy-MM-dd")
                const isToday = isSameDay(date, new Date())
                const weekend = isWeekend(date)

                const planned = visiblePeople.reduce((sum, person) => sum + getPersonWorkload(person.id, dateKey, personWorkItems), 0)
                const capacity = visiblePeople.length
                const remaining = capacity - planned

                return (
                  <tr
                    key={dateKey}
                    className={`border-b hover:bg-muted/50 ${isToday ? "bg-blue-50 border-l-4 border-l-blue-500" : ""} ${
                      weekend ? "bg-muted/30" : ""
                    } ${remaining < 0 ? "bg-red-50/70" : ""}`}
                  >
                    <td className="p-2 border-r font-medium sticky left-0 bg-background w-[200px]">
                      <div className="flex items-center gap-2">
                        <span>{format(date, "MM/dd")}</span>
                        <Badge variant="secondary">{format(date, "EEE")}</Badge>
                      </div>
                    </td>
                    <td className="p-2 text-center border-r w-[200px]">{Math.max(0, remaining).toFixed(2)}</td>
                    <td className="p-2 text-center border-r w-[200px]">{planned.toFixed(2)}</td>
                    {visiblePeople.map((person) => {
                      const workload = getPersonWorkload(person.id, dateKey, personWorkItems)
                      const assignments = getPersonProjects(person.id, dateKey, personWorkItems)
                      return (
                        <td key={person.id} className="p-2 text-center border-r w-[200px]">
                          {workload > 0 ? (
                            <TooltipContent workload={workload} assignments={assignments} />
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
        </TabsContent>

        <TabsContent value="timeline">
          <ResourceTimelineView
            projects={projects}
            people={visiblePeople}
            personWorkItems={personWorkItems}
            resolvedRange={resolvedRange}
            timeRange={timeRange}
          />
        </TabsContent>

        <TabsContent value="calendar">
          <ResourceCalendarView
            projects={projects}
            people={visiblePeople}
            personWorkItems={personWorkItems}
            resolvedRange={resolvedRange}
          />
        </TabsContent>

        <TabsContent value="projects">
          <ProjectResourceView
            projects={projects}
            people={people}
            personWorkItems={personWorkItems}
            resolvedRange={resolvedRange}
          />
        </TabsContent>

        <TabsContent value="roles">
          <RoleResourceView
            people={visiblePeople}
            personWorkItems={personWorkItems}
            resolvedRange={resolvedRange}
          />
        </TabsContent>

        <TabsContent value="alerts">
          <ResourceAlertsView
            people={visiblePeople}
            personMetrics={personMetrics}
          />
        </TabsContent>

        <TabsContent value="forecast">
          <ResourceForecastView
            projects={projects}
            people={visiblePeople}
            personWorkItems={personWorkItems}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function cloneFilterSettings(filters?: ResourceFilterPreferences | null) {
  const source = filters ?? DEFAULT_RESOURCE_FILTERS
  return {
    datePreset: source.datePreset,
    customRange: source.customRange ? { ...source.customRange } : undefined,
    roles: [...(source.roles ?? [])],
    contractTypes: [...(source.contractTypes ?? [])],
    statuses: [...(source.statuses ?? [])],
    search: source.search ?? "",
  }
}

function resolveDateRange(filters: ResourceFilterPreferences) {
  const now = new Date()
  const startOfThisWeek = startOfWeek(now, { weekStartsOn: 1 })
  switch (filters.datePreset) {
    case "this_week":
      return { from: startOfThisWeek, to: endOfWeek(now, { weekStartsOn: 1 }) }
    case "next_week": {
      const from = addWeeks(startOfThisWeek, 1)
      return { from, to: endOfWeek(from, { weekStartsOn: 1 }) }
    }
    case "this_month":
      return { from: startOfMonth(now), to: endOfMonth(now) }
    case "next_month": {
      const from = startOfMonth(addMonths(now, 1))
      return { from, to: endOfMonth(from) }
    }
    case "custom":
      if (filters.customRange?.from && filters.customRange?.to) {
        const from = new Date(filters.customRange.from)
        const to = new Date(filters.customRange.to)
        if (!Number.isNaN(from.getTime()) && !Number.isNaN(to.getTime())) {
          return { from, to }
        }
      }
      return { from: startOfThisWeek, to: endOfWeek(now, { weekStartsOn: 1 }) }
    default:
      return { from: startOfThisWeek, to: endOfWeek(now, { weekStartsOn: 1 }) }
  }
}

function computeTableRange(range: { from: Date; to: Date }, viewMode: "week" | "month") {
  if (viewMode === "week") {
    const to = addDays(range.from, 14)
    return { from: range.from, to: to < range.to ? to : range.to }
  }
  return range
}

function generateDateRange(start: Date, end: Date) {
  const dates: Date[] = []
  let cursor = new Date(start)
  while (cursor <= end) {
    dates.push(new Date(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return dates
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function isWeekend(date: Date) {
  const day = date.getDay()
  return day === 0 || day === 6
}

function mapPersonWorkItems(projects: Project[]) {
  const map = new Map<string, AssignedItem[]>()
  projects.forEach((project) => {
    ;(project.workItems ?? []).forEach((item) => {
      if (!item?.assigneeId) return
      if (!map.has(item.assigneeId)) {
        map.set(item.assigneeId, [])
      }
      map.get(item.assigneeId)!.push({ ...item, projectName: project.name })
    })
  })
  return map
}

interface PersonMetric {
  averageWorkload: number
  assignments: number
  status: ResourceStatusFilter
}

function buildPersonMetrics(
  people: Person[],
  assignments: Map<string, AssignedItem[]>,
  range: { from: Date; to: Date },
): Record<string, PersonMetric> {
  const map: Record<string, PersonMetric> = {}
  const totalDays = Math.max(1, differenceInCalendarDays(range.to, range.from) + 1)

  people.forEach((person) => {
    const items = assignments.get(person.id) ?? []
    const workloadDays = items.reduce((sum, item) => sum + getOverlapDays(range, item.start, item.end) * ((item.workloadPct ?? 0) / 100), 0)
    const averageWorkload = workloadDays / totalDays
    const assignmentsCount = items.filter((item) => overlapsRange(range, item.start, item.end)).length
    const status = determineStatus(averageWorkload, assignmentsCount)
    map[person.id] = { averageWorkload, assignments: assignmentsCount, status }
  })

  return map
}

function determineStatus(averageWorkload: number, assignments: number): ResourceStatusFilter {
  if (assignments === 0 || averageWorkload === 0) {
    return "unassigned"
  }
  if (averageWorkload > 1) {
    return "overloaded"
  }
  if (averageWorkload >= 0.7) {
    return "optimal"
  }
  return "available"
}

function getOverlapDays(range: { from: Date; to: Date }, start?: Date, end?: Date) {
  if (!start || !end) return 0
  const overlapStart = start > range.from ? start : range.from
  const overlapEnd = end < range.to ? end : range.to
  if (overlapStart > overlapEnd) return 0
  return differenceInCalendarDays(overlapEnd, overlapStart) + 1
}

function overlapsRange(range: { from: Date; to: Date }, start?: Date, end?: Date) {
  if (!start || !end) return false
  return start <= range.to && end >= range.from
}

function filterPeople(
  people: Person[],
  filters: ResourceFilterPreferences,
  metrics: Record<string, PersonMetric>,
) {
  const search = filters.search.trim().toLowerCase()
  return people.filter((person) => {
    const metric = metrics[person.id] ?? { averageWorkload: 0, assignments: 0, status: "unassigned" }

    if (filters.roles.length > 0 && !filters.roles.includes(person.role)) {
      return false
    }

    if (filters.contractTypes.length > 0 && !filters.contractTypes.includes(person.contractType)) {
      return false
    }

    if (filters.statuses.length > 0 && !filters.statuses.includes(metric.status)) {
      return false
    }

    if (search) {
      const haystack = `${person.name} ${person.skillStacks?.join(" ") ?? ""}`.toLowerCase()
      if (!haystack.includes(search)) {
        return false
      }
    }

    return true
  })
}

function buildContractBreakdown(people: Person[]) {
  const result: Record<ContractType, number> = { 정규직: 0, 계약직: 0, 프리랜서: 0 }
  people.forEach((person) => {
    if (!person.active) return
    result[person.contractType] = (result[person.contractType] ?? 0) + 1
  })
  return result
}

function calculateMonthOverMonthChange(people: Person[]) {
  const now = new Date()
  const currentMonthStart = startOfMonth(now)
  const previousMonthStart = startOfMonth(addMonths(now, -1))
  const previousMonthEnd = endOfMonth(previousMonthStart)

  const currentActive = people.filter((person) => person.active && (!person.createdAt || person.createdAt <= now)).length
  const previousActive = people.filter(
    (person) => person.active && person.createdAt && person.createdAt <= previousMonthEnd && person.createdAt >= previousMonthStart,
  ).length

  return currentActive - previousActive
}

function buildKpis(
  metrics: Record<string, PersonMetric>,
  people: Person[],
  timeEntries: TimeEntry[],
  settings: Settings | null | undefined,
  assignments: Map<string, AssignedItem[]>,
) {
  const metricValues = Object.values(metrics)
  const totalAverageWorkload =
    metricValues.reduce((sum, metric) => sum + metric.averageWorkload, 0) / Math.max(1, metricValues.length)
  const averageAvailability = Math.max(0, 100 - totalAverageWorkload * 100)

  const activePeople = people.filter((person) => person.active)
  const assignedCount = activePeople.filter((person) => (metrics[person.id]?.assignments ?? 0) > 0).length
  const assignmentRate = activePeople.length > 0 ? (assignedCount / activePeople.length) * 100 : 0

  const weekRange = resolveDateRange({ ...DEFAULT_RESOURCE_FILTERS, datePreset: "this_week" })
  const workHoursPerDay = settings?.workHoursPerDay ?? 8

  const activeIds = new Set(activePeople.map((person) => person.id))
  let totalExpectedHours = 0
  assignments.forEach((items, personId) => {
    if (!activeIds.has(personId)) return
    items.forEach((item) => {
      if (overlapsRange(weekRange, item.start, item.end)) {
        totalExpectedHours += getExpectedHoursForItem(item, weekRange, workHoursPerDay)
      }
    })
  })

  const totalActualHours = timeEntries
    .filter((entry) => isWithinRange(entry.date, weekRange))
    .reduce((sum, entry) => sum + (entry.actualHours ?? 0), 0)

  return {
    averageAvailability,
    assignmentRate,
    assignedCount,
    totalExpectedHours,
    totalActualHours,
  }
}

function isWithinRange(dateString: string, range: { from: Date; to: Date }) {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return false
  return date >= range.from && date <= range.to
}

function getExpectedHoursForItem(item: AssignedItem, range: { from: Date; to: Date }, hoursPerDay: number) {
  const overlapStart = item.start > range.from ? item.start : range.from
  const overlapEnd = item.end < range.to ? item.end : range.to
  if (overlapStart > overlapEnd) return 0
  let cursor = new Date(overlapStart)
  let hours = 0
  while (cursor <= overlapEnd) {
    if (!isWeekend(cursor)) {
      hours += hoursPerDay * ((item.workloadPct ?? 0) / 100)
    }
    cursor = addDays(cursor, 1)
  }
  return hours
}

function summarizeStatuses(metrics: Record<string, PersonMetric>) {
  const result: Record<ResourceStatusFilter, number> = {
    overloaded: 0,
    optimal: 0,
    available: 0,
    unassigned: 0,
  }
  Object.values(metrics).forEach((metric) => {
    result[metric.status] += 1
  })
  return result
}

function getPersonWorkload(personId: string, dateStr: string, assignments: Map<string, AssignedItem[]>) {
  const items = assignments.get(personId) ?? []
  return items
    .filter((item) => isDateBetween(dateStr, item.start, item.end))
    .reduce((sum, item) => sum + (item.workloadPct ?? 0) / 100, 0)
}

function getPersonProjects(personId: string, dateStr: string, assignments: Map<string, AssignedItem[]>) {
  const items = assignments.get(personId) ?? []
  return items
    .filter((item) => isDateBetween(dateStr, item.start, item.end))
    .map((item) => ({ name: item.projectName, workload: (item.workloadPct ?? 0) / 100 }))
}

function isDateBetween(dateStr: string, start?: Date, end?: Date) {
  if (!start || !end) return false
  const startKey = format(start, "yyyy-MM-dd")
  const endKey = format(end, "yyyy-MM-dd")
  return dateStr >= startKey && dateStr <= endKey
}

function TooltipContent({ workload, assignments }: { workload: number; assignments: Array<{ name: string; workload: number }> }) {
  return (
    <div>
      <div className="font-semibold text-foreground">{(workload * 100).toFixed(0)}%</div>
      <div className="text-[10px] text-muted-foreground">
        {assignments.map((assignment, index) => (
          <div key={`${assignment.name}-${index}`}>
            {assignment.name} ({(assignment.workload * 100).toFixed(0)}%)
          </div>
        ))}
      </div>
    </div>
  )
}

interface MultiSelectProps {
  label: string
  emptyLabel: string
  options: string[]
  values: string[]
  onChange: (values: string[]) => void
  optionLabels?: Record<string, string>
}

function MultiSelectFilter({ label, emptyLabel, options, values, onChange, optionLabels }: MultiSelectProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Filter className="h-4 w-4" />
          {values.length > 0 ? `${label}: ${values.length}` : emptyLabel}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option}
            checked={values.includes(option)}
            onCheckedChange={(checked) => {
              if (checked) {
                onChange([...values, option])
              } else {
                onChange(values.filter((value) => value !== option))
              }
            }}
          >
            {optionLabels?.[option] ?? option}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function DatePresetSelect({
  filters,
  onChange,
}: {
  filters: ResourceFilterPreferences
  onChange: React.Dispatch<React.SetStateAction<ResourceFilterPreferences>>
}) {
  return (
    <div className="flex items-center gap-2">
      <Label className="text-xs text-muted-foreground">Date</Label>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <CalendarIcon className="h-4 w-4" />
            {presetLabel(filters.datePreset)}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {["this_week", "next_week", "this_month", "next_month", "custom"].map((preset) => (
            <DropdownMenuCheckboxItem
              key={preset}
              checked={filters.datePreset === preset}
              onCheckedChange={() => {
                onChange((prev) => ({
                  ...prev,
                  datePreset: preset as ResourceFilterPreferences["datePreset"],
                  customRange: preset === "custom" ? prev.customRange : undefined,
                }))
              }}
            >
              {presetLabel(preset as ResourceFilterPreferences["datePreset"])}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {filters.datePreset === "custom" && (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <CalendarIcon className="h-4 w-4" />
              {filters.customRange?.from && filters.customRange?.to
                ? `${format(new Date(filters.customRange.from), "MM/dd")} - ${format(new Date(filters.customRange.to), "MM/dd")}`
                : "Select range"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="p-0">
            <Calendar
              mode="range"
              numberOfMonths={2}
              selected={{
                from: filters.customRange?.from ? new Date(filters.customRange.from) : undefined,
                to: filters.customRange?.to ? new Date(filters.customRange.to) : undefined,
              }}
              onSelect={(range) =>
                onChange((prev) => ({
                  ...prev,
                  customRange: {
                    from: range?.from?.toISOString() ?? null,
                    to: range?.to?.toISOString() ?? null,
                  },
                }))
              }
            />
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}

function presetLabel(preset: ResourceFilterPreferences["datePreset"]) {
  switch (preset) {
    case "this_week":
      return "This week"
    case "next_week":
      return "Next week"
    case "this_month":
      return "This month"
    case "next_month":
      return "Next month"
    case "custom":
      return "Custom range"
  }
}

function getUniqueRoles(people: Person[]): PersonRole[] {
  return Array.from(new Set(people.map((person) => person.role))).sort() as PersonRole[]
}

function availabilityColor(value: number) {
  if (value >= 70) return "text-emerald-600"
  if (value >= 40) return "text-amber-600"
  return "text-red-600"
}

// View Components
interface ResourceTimelineViewProps {
  projects: Project[]
  people: Person[]
  personWorkItems: Map<string, AssignedItem[]>
  resolvedRange: { from: Date; to: Date }
  timeRange: "week" | "month"
}

function ResourceTimelineView({ projects, people, personWorkItems, resolvedRange, timeRange }: ResourceTimelineViewProps) {
  const dateRange = useMemo(() => {
    const dates: Date[] = []
    const current = new Date(resolvedRange.from)
    while (current <= resolvedRange.to) {
      dates.push(new Date(current))
      current.setDate(current.getDate() + 1)
    }
    return dates
  }, [resolvedRange])

  const projectColors = useMemo(() => {
    const colors: Record<string, string> = {}
    projects.forEach((project, idx) => {
      const hue = (idx * 137.508) % 360 // Golden angle for color distribution
      colors[project.id] = `hsl(${hue}, 70%, 50%)`
    })
    return colors
  }, [projects])

  return (
    <Card className="p-4">
      <div className="overflow-x-auto">
        <div className="min-w-full" style={{ minWidth: `${dateRange.length * 40 + 200}px` }}>
          <div className="sticky left-0 z-20 bg-background border-r border-b">
            <div className="p-2 font-medium text-xs">Person</div>
          </div>
          <div className="grid" style={{ gridTemplateColumns: `200px repeat(${dateRange.length}, minmax(40px, 1fr))` }}>
            {/* Header */}
            <div className="sticky left-0 z-10 bg-muted border-r border-b p-2 text-xs font-medium">Person</div>
            {dateRange.map((date) => (
              <div
                key={date.toISOString()}
                className={`border-b p-1 text-xs text-center ${isWeekend(date) ? "bg-muted/30" : ""} ${isSameDay(date, new Date()) ? "bg-blue-50 border-l-2 border-l-blue-500" : ""}`}
              >
                {format(date, "MM/dd")}
              </div>
            ))}

            {/* Rows */}
            {people.map((person) => {
              const assignments = personWorkItems.get(person.id) || []
              return (
                <React.Fragment key={person.id}>
                  <div className="sticky left-0 z-10 bg-background border-r border-b p-2 text-xs">
                    <div className="font-medium">{person.name}</div>
                    <Badge variant="outline" className="text-xs mt-1">
                      {person.role}
                    </Badge>
                  </div>
                  {dateRange.map((date) => {
                    const dateKey = format(date, "yyyy-MM-dd")
                    const dayAssignments = assignments.filter((item) => isDateBetween(dateKey, item.start, item.end))
                    const totalWorkload = dayAssignments.reduce((sum, item) => sum + (item.workloadPct || 0), 0)
                    const availability = Math.max(0, 100 - totalWorkload)

                    let bgColor = "bg-gray-100"
                    if (totalWorkload === 0) {
                      bgColor = "bg-gray-50"
                    } else if (availability >= 70) {
                      bgColor = "bg-emerald-100"
                    } else if (availability >= 40) {
                      bgColor = "bg-amber-100"
                    } else {
                      bgColor = "bg-red-100"
                    }

                    return (
                      <div
                        key={dateKey}
                        className={`border-b p-1 text-xs text-center ${bgColor} ${isWeekend(date) ? "opacity-70" : ""}`}
                        title={`${person.name} - ${format(date, "MMM dd")}: ${totalWorkload.toFixed(1)}% workload`}
                      >
                        {dayAssignments.length > 0 && (
                          <div className="space-y-0.5">
                            {dayAssignments.slice(0, 2).map((item) => (
                              <div
                                key={item.id}
                                className="h-2 rounded"
                                style={{
                                  backgroundColor: projectColors[item.projectId || ""] || "#888",
                                  width: `${Math.min(100, (item.workloadPct || 0))}%`,
                                }}
                                title={`${item.projectName}: ${item.workloadPct?.toFixed(1)}%`}
                              />
                            ))}
                            {dayAssignments.length > 2 && (
                              <div className="text-[8px] text-muted-foreground">+{dayAssignments.length - 2}</div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </React.Fragment>
              )
            })}
          </div>
        </div>
      </div>
    </Card>
  )
}

interface ResourceCalendarViewProps {
  projects: Project[]
  people: Person[]
  personWorkItems: Map<string, AssignedItem[]>
  resolvedRange: { from: Date; to: Date }
}

function ResourceCalendarView({ projects, people, personWorkItems, resolvedRange }: ResourceCalendarViewProps) {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)

  const heatmapData = useMemo(() => {
    const dataMap = new Map<string, { date: Date; availability: number; workload: number }>()
    const current = new Date(resolvedRange.from)
    const end = new Date(resolvedRange.to)

    while (current <= end) {
      const dateKey = format(current, "yyyy-MM-dd")
      let totalWorkload = 0
      let peopleCount = 0

      people.forEach((person) => {
        const assignments = personWorkItems.get(person.id) || []
        const dayAssignments = assignments.filter((item) => isDateBetween(dateKey, item.start, item.end))
        if (dayAssignments.length > 0) {
          const personWorkload = dayAssignments.reduce((sum, item) => sum + (item.workloadPct || 0), 0)
          totalWorkload += personWorkload
          peopleCount++
        }
      })

      const avgWorkload = peopleCount > 0 ? totalWorkload / peopleCount : 0
      const availability = Math.max(0, 100 - avgWorkload)

      dataMap.set(dateKey, {
        date: new Date(current),
        availability,
        workload: avgWorkload,
      })

      current.setDate(current.getDate() + 1)
    }

    return dataMap
  }, [people, personWorkItems, resolvedRange])

  // Get month range for display
  const monthStart = startOfMonth(resolvedRange.from)
  const monthEnd = endOfMonth(resolvedRange.to)
  const weeks = useMemo(() => {
    const weeks: Date[][] = []
    let currentWeekStart = startOfWeek(monthStart, { weekStartsOn: 1 }) // Monday
    const end = endOfWeek(monthEnd, { weekStartsOn: 1 })

    while (currentWeekStart <= end) {
      const week: Date[] = []
      for (let i = 0; i < 7; i++) {
        const date = addDays(currentWeekStart, i)
        week.push(date)
      }
      weeks.push(week)
      currentWeekStart = addWeeks(currentWeekStart, 1)
    }
    return weeks
  }, [monthStart, monthEnd])

  const getAvailabilityColor = (availability: number) => {
    if (availability >= 70) return "bg-emerald-500"
    if (availability >= 50) return "bg-emerald-300"
    if (availability >= 30) return "bg-amber-300"
    if (availability >= 10) return "bg-orange-400"
    return "bg-red-500"
  }

  const getAvailabilityIntensity = (availability: number) => {
    if (availability >= 80) return "opacity-100"
    if (availability >= 60) return "opacity-90"
    if (availability >= 40) return "opacity-75"
    if (availability >= 20) return "opacity-60"
    return "opacity-50"
  }

  // Determine text color based on background color for better visibility
  const getTextColor = (availability: number) => {
    if (availability >= 70) return "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
    if (availability >= 50) return "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
    if (availability >= 30) return "text-gray-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]"
    if (availability >= 10) return "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
    return "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
  }

  const selectedDateData = selectedDate ? heatmapData.get(format(selectedDate, "yyyy-MM-dd")) : null

  return (
    <Card className="p-4">
      <CardHeader>
        <CardTitle>Resource Availability Heatmap</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <div className="inline-block min-w-full">
              <div className="grid grid-cols-7 gap-1 mb-2">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                  <div key={day} className="text-center text-xs font-medium text-muted-foreground p-1">
                    {day}
                  </div>
                ))}
              </div>
              {weeks.map((week, weekIdx) => (
                <div key={weekIdx} className="grid grid-cols-7 gap-1">
                  {week.map((date) => {
                    const dateKey = format(date, "yyyy-MM-dd")
                    const data = heatmapData.get(dateKey)
                    const isInRange = date >= resolvedRange.from && date <= resolvedRange.to
                    const isToday = isSameDay(date, new Date())
                    const isSelected = selectedDate && isSameDay(date, selectedDate)
                    const isWeekendDay = isWeekend(date)

                    if (!isInRange) {
                      return (
                        <div
                          key={dateKey}
                          className="aspect-square rounded border border-transparent bg-muted/20"
                        />
                      )
                    }

                    const availability = data?.availability ?? 100
                    const colorClass = getAvailabilityColor(availability)
                    const intensityClass = getAvailabilityIntensity(availability)
                    const textColorClass = getTextColor(availability)

                    return (
                      <div
                        key={dateKey}
                        className={`aspect-square rounded border-2 cursor-pointer transition-all hover:scale-110 hover:z-10 relative ${
                          isSelected ? "border-primary ring-2 ring-primary" : isToday ? "border-blue-500" : "border-transparent"
                        } ${isWeekendDay ? "opacity-70" : ""} ${colorClass} ${intensityClass}`}
                        onClick={() => setSelectedDate(date)}
                        title={`${format(date, "MMM dd, yyyy")}: ${availability.toFixed(1)}% availability`}
                      >
                        <div className={`absolute inset-0 flex flex-col items-center justify-center text-[10px] font-semibold ${textColorClass}`}>
                          <div className="font-bold">{format(date, "d")}</div>
                          {data && <div className="text-[8px] opacity-90">{availability.toFixed(0)}%</div>}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          {selectedDateData && (
            <Card className="mt-4 p-4 bg-muted/50">
              <div className="space-y-2">
                <div className="font-semibold">{format(selectedDate!, "MMMM dd, yyyy")}</div>
                <div className="text-sm space-y-1">
                  <div>
                    <span className="text-muted-foreground">Team Average Availability: </span>
                    <span className="font-semibold">{selectedDateData.availability.toFixed(1)}%</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Team Average Workload: </span>
                    <span className="font-semibold">{selectedDateData.workload.toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            </Card>
          )}

          <div className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>Less Available</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 bg-red-500 rounded"></div>
                <div className="w-3 h-3 bg-orange-400 rounded"></div>
                <div className="w-3 h-3 bg-amber-300 rounded"></div>
                <div className="w-3 h-3 bg-emerald-300 rounded"></div>
                <div className="w-3 h-3 bg-emerald-500 rounded"></div>
              </div>
              <span>More Available</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

interface ProjectResourceViewProps {
  projects: Project[]
  people: Person[]
  personWorkItems: Map<string, AssignedItem[]>
  resolvedRange: { from: Date; to: Date }
}

function ProjectResourceView({ projects, people, personWorkItems, resolvedRange }: ProjectResourceViewProps) {
  // Calculate profitability color
  const getProfitabilityColor = (profitability: number) => {
    if (profitability >= 70) return "text-emerald-600 font-semibold"
    if (profitability >= 50) return "text-emerald-500 font-semibold"
    if (profitability >= 30) return "text-amber-500 font-semibold"
    if (profitability >= 10) return "text-orange-500 font-semibold"
    return "text-red-500 font-semibold"
  }

  const getProfitabilityBgColor = (profitability: number) => {
    if (profitability >= 70) return "bg-emerald-50 border-emerald-200"
    if (profitability >= 50) return "bg-emerald-50/50 border-emerald-200/50"
    if (profitability >= 30) return "bg-amber-50 border-amber-200"
    if (profitability >= 10) return "bg-orange-50 border-orange-200"
    return "bg-red-50 border-red-200"
  }

  const projectResources = useMemo(() => {
    return projects.map((project) => {
      const assignedPeople = new Set<string>()
      const roleCounts: Record<PersonRole, number> = {
        PM: 0,
        Designer: 0,
        Dev: 0,
        "No-code": 0,
        QA: 0,
        Sales: 0,
      }
      let totalWorkHours = 0
      let totalWorkload = 0
      let peopleCount = 0
      let totalEstimatedCost = 0

      project.workItems?.forEach((workItem) => {
        if (workItem.assigneeId) {
          assignedPeople.add(workItem.assigneeId)
          const person = people.find((p) => p.id === workItem.assigneeId)
          if (person) {
            roleCounts[person.role] = (roleCounts[person.role] || 0) + 1
            totalWorkHours += workItem.estimatedWorkHours || 0
            totalWorkload += workItem.workloadPct || 0
            peopleCount++
          }
        }
        totalEstimatedCost += workItem.estimatedCost || 0
      })

      const avgWorkload = peopleCount > 0 ? totalWorkload / peopleCount : 0
      const roleDistribution = Object.entries(roleCounts)
        .filter(([_, count]) => count > 0)
        .map(([role, count]) => `${role} ${count}`)
        .join(", ")

      // Calculate profitability: 100 * (1 - (예상 비용 / 전체 계약 금액))
      const contractAmount = project.amount || 0
      const profitability = contractAmount > 0 ? 100 * (1 - totalEstimatedCost / contractAmount) : 0

      return {
        project,
        assignedPeople: Array.from(assignedPeople).map((id) => people.find((p) => p.id === id)).filter((p): p is Person => p !== undefined),
        roleDistribution,
        totalWorkHours,
        avgWorkload,
        peopleCount,
        profitability,
      }
    })
  }, [projects, people, personWorkItems, resolvedRange])

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projectResources.map(({ project, assignedPeople, roleDistribution, totalWorkHours, avgWorkload, peopleCount, profitability }) => {
          const salesOwner = people.find((p) => p.id === project.salesOwnerId)
          const pmOwner = project.pmOwnerId ? people.find((p) => p.id === project.pmOwnerId) : null

          return (
            <Card key={project.id} className={`p-4 border-2 ${getProfitabilityBgColor(profitability)}`}>
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold text-base">{project.name}</div>
                    {project.companyId && (
                      <div className="text-sm text-muted-foreground">Company ID: {project.companyId}</div>
                    )}
                    <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                      {salesOwner && (
                        <div>
                          <span className="font-medium">Sales: </span>
                          <span>{salesOwner.name}</span>
                        </div>
                      )}
                      {pmOwner && (
                        <div>
                          <span className="font-medium">PM: </span>
                          <span>{pmOwner.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <Badge variant={project.status === "진행" ? "default" : "outline"}>{project.status}</Badge>
                </div>
              <div className="space-y-2 text-sm">
                <div className={`p-2 rounded-md border ${getProfitabilityBgColor(profitability)}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Expected Profitability: </span>
                    <span className={getProfitabilityColor(profitability)}>
                      {profitability.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">Assigned: </span>
                  <span className="font-semibold">{peopleCount} people</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Roles: </span>
                  <span>{roleDistribution || "None"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Work Hours: </span>
                  <span>{totalWorkHours.toFixed(1)}h</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Avg Workload: </span>
                  <span className={availabilityColor(100 - avgWorkload)}>{avgWorkload.toFixed(1)}%</span>
                </div>
              </div>
              {assignedPeople.length > 0 && (
                <div className="flex items-center gap-2 pt-2 border-t">
                  <div className="flex -space-x-2">
                    {assignedPeople.slice(0, 5).map((person) => (
                      <div
                        key={person.id}
                        className="w-8 h-8 rounded-full bg-primary/10 border-2 border-background flex items-center justify-center text-xs font-semibold"
                        title={person.name}
                      >
                        {person.name.charAt(0)}
                      </div>
                    ))}
                  </div>
                  {assignedPeople.length > 5 && (
                    <span className="text-xs text-muted-foreground">+{assignedPeople.length - 5}</span>
                  )}
                </div>
              )}
            </div>
          </Card>
          )
        })}
      </div>
    </div>
  )
}

interface RoleResourceViewProps {
  people: Person[]
  personWorkItems: Map<string, AssignedItem[]>
  resolvedRange: { from: Date; to: Date }
}

function RoleResourceView({ people, personWorkItems, resolvedRange }: RoleResourceViewProps) {
  const roleStats = useMemo(() => {
    const stats: Record<PersonRole, { people: Person[]; totalPeople: number; assignedCount: number; skillStacks: Map<string, number> }> = {
      PM: { people: [], totalPeople: 0, assignedCount: 0, skillStacks: new Map() },
      Designer: { people: [], totalPeople: 0, assignedCount: 0, skillStacks: new Map() },
      Dev: { people: [], totalPeople: 0, assignedCount: 0, skillStacks: new Map() },
      "No-code": { people: [], totalPeople: 0, assignedCount: 0, skillStacks: new Map() },
      QA: { people: [], totalPeople: 0, assignedCount: 0, skillStacks: new Map() },
      Sales: { people: [], totalPeople: 0, assignedCount: 0, skillStacks: new Map() },
    }

    people.forEach((person) => {
      const role = person.role
      if (stats[role]) {
        stats[role].people.push(person)
        stats[role].totalPeople++
        const assignments = personWorkItems.get(person.id) || []
        if (assignments.length > 0) {
          stats[role].assignedCount++
        }
        person.skillStacks?.forEach((skill) => {
          const count = stats[role].skillStacks.get(skill) || 0
          stats[role].skillStacks.set(skill, count + 1)
        })
      }
    })

    return stats
  }, [people, personWorkItems])

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Object.entries(roleStats).map(([role, stats]) => {
          const assignmentRate = stats.totalPeople > 0 ? (stats.assignedCount / stats.totalPeople) * 100 : 0
          const topSkills = Array.from(stats.skillStacks.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([skill]) => skill)

          return (
            <Card key={role} className="p-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-lg">{role}</div>
                  <Badge variant="outline">{stats.totalPeople} people</Badge>
                </div>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Assigned: </span>
                    <span className="font-semibold">{stats.assignedCount}</span>
                    <span className="text-muted-foreground"> ({assignmentRate.toFixed(1)}%)</span>
                  </div>
                  {topSkills.length > 0 && (
                    <div>
                      <span className="text-muted-foreground">Top Skills: </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {topSkills.map((skill) => (
                          <Badge key={skill} variant="secondary" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {stats.people.length > 0 && (
                  <div className="pt-2 border-t">
                    <div className="text-xs text-muted-foreground mb-1">People:</div>
                    <div className="flex flex-wrap gap-1">
                      {stats.people.slice(0, 5).map((person) => (
                        <Badge key={person.id} variant="outline" className="text-xs cursor-pointer hover:bg-primary/10">
                          {person.name}
                        </Badge>
                      ))}
                      {stats.people.length > 5 && (
                        <Badge variant="outline" className="text-xs">
                          +{stats.people.length - 5}
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

interface ResourceAlertsViewProps {
  people: Person[]
  personMetrics: Record<string, PersonMetric>
}

function ResourceAlertsView({ people, personMetrics }: ResourceAlertsViewProps) {
  const overloadedPeople = useMemo(() => {
    return people
      .map((person) => {
        const metric = personMetrics[person.id]
        if (!metric) return null
        const avgWorkload = metric.averageWorkload
        if (avgWorkload > 100) {
          return { person, metric, excessWorkload: avgWorkload - 100 }
        }
        return null
      })
      .filter((p): p is { person: Person; metric: PersonMetric; excessWorkload: number } => p !== null)
      .sort((a, b) => b.metric.averageWorkload - a.metric.averageWorkload)
  }, [people, personMetrics])

  const idlePeople = useMemo(() => {
    return people
      .map((person) => {
        const metric = personMetrics[person.id]
        if (!metric || metric.assignments === 0) {
          return person
        }
        return null
      })
      .filter((p): p is Person => p !== null)
  }, [people, personMetrics])

  return (
    <div className="space-y-6">
      {(overloadedPeople.length > 0 || idlePeople.length > 0) && (
        <div className="space-y-2">
          {overloadedPeople.length > 0 && (
            <Card className="p-4 border-destructive/50 bg-destructive/5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <span className="font-semibold">
                  {overloadedPeople.length} people are overloaded (workload &gt;100%)
                </span>
              </div>
            </Card>
          )}
          {idlePeople.length > 0 && (
            <Card className="p-4 border-blue-500/50 bg-blue-500/5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-blue-600" />
                <span className="font-semibold">
                  {idlePeople.length} people are unassigned
                </span>
              </div>
            </Card>
          )}
        </div>
      )}

      {overloadedPeople.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Overloaded People</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="p-2 text-left">Name</th>
                    <th className="p-2 text-left">Role</th>
                    <th className="p-2 text-right">Workload</th>
                    <th className="p-2 text-right">Excess</th>
                    <th className="p-2 text-left">Projects</th>
                    <th className="p-2 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {overloadedPeople.map(({ person, metric, excessWorkload }) => (
                    <tr key={person.id} className="border-b hover:bg-muted/50">
                      <td className="p-2 font-medium">{person.name}</td>
                      <td className="p-2">
                        <Badge variant="outline">{person.role}</Badge>
                      </td>
                      <td className="p-2 text-right text-destructive font-semibold">
                        {metric.averageWorkload.toFixed(1)}%
                      </td>
                      <td className="p-2 text-right text-destructive">
                        +{excessWorkload.toFixed(1)}%
                      </td>
                      <td className="p-2">{metric.assignments}</td>
                      <td className="p-2">
                        <Button variant="outline" size="sm">
                          Reassign
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {idlePeople.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Unassigned People</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {idlePeople.map((person) => (
                <Card key={person.id} className="p-4">
                  <div className="space-y-2">
                    <div className="font-semibold">{person.name}</div>
                    <Badge variant="outline">{person.role}</Badge>
                    {person.skillStacks && person.skillStacks.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {person.skillStacks.slice(0, 3).map((skill: string, idx: number) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2 mt-4">
                      <Button variant="outline" size="sm" className="flex-1">
                        Assign Work
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1">
                        Recommend
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {overloadedPeople.length === 0 && idlePeople.length === 0 && (
        <Card className="p-8">
          <div className="text-center text-muted-foreground">
            <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">No alerts</p>
            <p className="text-sm">All resources are optimally allocated</p>
          </div>
        </Card>
      )}
    </div>
  )
}

interface ResourceForecastViewProps {
  projects: Project[]
  people: Person[]
  personWorkItems: Map<string, AssignedItem[]>
}

function ResourceForecastView({ projects, people, personWorkItems }: ResourceForecastViewProps) {
  const forecastData = useMemo(() => {
    const today = new Date()
    const weeks: Array<{ week: string; availability: number; uncertaintyMin: number; uncertaintyMax: number }> = []

    for (let i = 0; i < 4; i++) {
      const weekStart = addWeeks(today, i)
      const weekEnd = addWeeks(weekStart, 1)
      const weekRange = { from: weekStart, to: weekEnd }

      let totalWorkload = 0
      let peopleCount = 0

      people.forEach((person) => {
        const assignments = personWorkItems.get(person.id) || []
        const weekWorkload = assignments.reduce((sum, item) => {
          const overlap = getOverlapDays(weekRange, item.start, item.end)
          if (overlap > 0) {
            return sum + (item.workloadPct || 0) * (overlap / 7)
          }
          return sum
        }, 0)
        totalWorkload += weekWorkload
        peopleCount++
      })

      const avgWorkload = peopleCount > 0 ? totalWorkload / peopleCount : 0
      const availability = Math.max(0, 100 - avgWorkload)
      const uncertainty = Math.max(5, avgWorkload * 0.1) // 10% uncertainty

      weeks.push({
        week: `Week ${i + 1}`,
        availability: Math.round(availability * 10) / 10,
        uncertaintyMin: Math.max(0, Math.round((availability - uncertainty) * 10) / 10),
        uncertaintyMax: Math.min(100, Math.round((availability + uncertainty) * 10) / 10),
      })
    }

    return weeks
  }, [people, personWorkItems])

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>4-Week Resource Forecast</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={forecastData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="week" />
              <YAxis domain={[0, 100]} label={{ value: "Availability %", angle: -90, position: "insideLeft" }} />
              <Tooltip
                formatter={(value: number) => [`${value.toFixed(1)}%`, "Availability"]}
                labelFormatter={(label) => label}
              />
              <Line
                type="monotone"
                dataKey="availability"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ r: 4 }}
                name="Expected Availability"
              />
              <Line
                type="monotone"
                dataKey="uncertaintyMin"
                stroke="hsl(var(--muted))"
                strokeWidth={1}
                strokeDasharray="5 5"
                dot={false}
                name="Min"
              />
              <Line
                type="monotone"
                dataKey="uncertaintyMax"
                stroke="hsl(var(--muted))"
                strokeWidth={1}
                strokeDasharray="5 5"
                dot={false}
                name="Max"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What-If Simulation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            What-If simulation feature - Coming Soon
            <p className="text-sm mt-2">Add new projects, change work item duration, or modify team composition</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
