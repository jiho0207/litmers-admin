"use client"

import { useState, useMemo, useEffect, useCallback } from "react"
import { useStore } from "@/lib/hooks/use-store"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Plus, Pencil } from "lucide-react"
import { formatDate } from "@/lib/utils/format"
import { ExtraWorkDialog } from "@/components/personal-work/extra-work-dialog"
import { TimelineCalendar } from "@/components/personal-work/timeline-calendar"
import { TimeEntryDialog } from "@/components/personal-work/time-entry-dialog"
import { BulkTimeEntryDialog } from "@/components/personal-work/bulk-time-entry-dialog"
import type { TimeEntry, WorkItem, Project } from "@/lib/types"

export default function PersonalWorkPage() {
  const { projects, people, store } = useStore()
  const { settings: remoteSettings } = useSettings()
  const settings =
    remoteSettings ?? {
      projectTypes: [],
      devModes: [],
      tags: [],
      workHoursPerDay: 8,
      workDaysThisMonth: [],
    }
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedPersonId, setSelectedPersonId] = useState<string>("person-1")
  const [extraWorkDialogOpen, setExtraWorkDialogOpen] = useState(false)
  const [hiddenWorkItems, setHiddenWorkItems] = useState<Set<string>>(new Set())
  const [showHidden, setShowHidden] = useState(false)
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([])
  const [timeEntriesLoading, setTimeEntriesLoading] = useState(false)
  const [timeEntryDialogOpen, setTimeEntryDialogOpen] = useState(false)
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false)
  const [activeWorkItem, setActiveWorkItem] = useState<(WorkItem & { project: Project }) | null>(null)
  const [bulkWorkItem, setBulkWorkItem] = useState<(WorkItem & { project: Project }) | null>(null)
  const [workItemAggregates, setWorkItemAggregates] = useState<Record<string, number>>({})

  const formatDateShort = (date: Date): string => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}.${month}.${day}`
  }

  const calculateExpectedHours = (workItem: WorkItem) => {
    return (settings.workHoursPerDay * workItem.workloadPct) / 100
  }

  const getActualHours = (workItem: WorkItem, dateStr: string): number => {
    const entry = timeEntries.find((e) => e.workItemId === workItem.id && e.date === dateStr)
    return entry?.actualHours ?? 0
  }

  const getTaskStatus = (workItem: WorkItem): "Scheduled" | "In Progress" | "Completed" | "Delayed" => {
    if (workItem.status === "완료됨") return "Completed"

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const start = new Date(workItem.start)
    start.setHours(0, 0, 0, 0)
    const end = new Date(workItem.end)
    end.setHours(0, 0, 0, 0)

    if (today < start) return "Scheduled"
    if (today > end) return "Delayed"
    return "In Progress"
  }

  const weekDays = useMemo(() => {
    const start = new Date(selectedDate)
    const day = start.getDay()
    const diff = start.getDate() - day + (day === 0 ? -6 : 1)
    const monday = new Date(start.setDate(diff))

    const days: Date[] = []
    for (let i = 0; i < 7; i++) {
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      days.push(date)
    }
    return days
  }, [selectedDate])

  const myWorkItems = useMemo<Array<WorkItem & { project: Project }>>(() => {
    return projects.flatMap((project) =>
      (project.workItems || []).filter((wi) => wi.assigneeId === selectedPersonId).map((wi) => ({ ...wi, project })),
    )
  }, [projects, selectedPersonId])

  const refreshAggregates = useCallback(async () => {
    if (!store) return
    const totals: Record<string, number> = {}
    await Promise.all(
      myWorkItems.map(async (wi) => {
        const entries = await store.getTimeEntriesForWorkItem(wi.id)
        totals[wi.id] = entries.reduce((sum, entry) => sum + entry.actualHours, 0)
      }),
    )
    setWorkItemAggregates(totals)
  }, [store, myWorkItems])

  useEffect(() => {
    void refreshAggregates()
  }, [refreshAggregates])

  const workItemsForDate = useMemo(() => {
    const dateStr = formatDate(selectedDate).split(" ")[0]
    return myWorkItems.filter((wi) => {
      const start = new Date(wi.start)
      const end = new Date(wi.end)
      const selected = new Date(selectedDate)
      return selected >= start && selected <= end
    })
  }, [myWorkItems, selectedDate])

  const extraWorkForDate = useMemo(() => {
    const dateStr = formatDate(selectedDate).split(" ")[0]
    return timeEntries.filter((e) => e.assigneeId === selectedPersonId && e.date === dateStr && e.status === "EXTRA")
  }, [timeEntries, selectedPersonId, selectedDate])

  const selectedDateStr = useMemo(() => formatDate(selectedDate).split(" ")[0], [selectedDate])

  const refreshDailyEntries = useCallback(async () => {
    if (!store) return
    setTimeEntriesLoading(true)
    try {
      const entries = await store.getTimeEntriesForDate(selectedPersonId, selectedDateStr)
      setTimeEntries(entries)
    } finally {
      setTimeEntriesLoading(false)
    }
  }, [store, selectedPersonId, selectedDateStr])

  useEffect(() => {
    void refreshDailyEntries()
  }, [refreshDailyEntries])

  const totalExpected = useMemo(() => {
    return workItemsForDate.reduce((sum, wi) => sum + calculateExpectedHours(wi), 0)
  }, [workItemsForDate, settings.workHoursPerDay])

  const totalActual = useMemo(() => {
    return (
      workItemsForDate.reduce((sum, wi) => {
        return sum + getActualHours(wi, selectedDateStr)
      }, 0) + extraWorkForDate.reduce((sum, e) => sum + e.actualHours, 0)
    )
  }, [workItemsForDate, extraWorkForDate, selectedDateStr])

  const workStatus = useMemo(() => {
    return totalActual > settings.workHoursPerDay ? "Over" : totalActual < settings.workHoursPerDay ? "Under" : "Normal"
  }, [totalActual, settings.workHoursPerDay])

  const getTimeEntry = (workItemId: string): TimeEntry | null => {
    return (timeEntries || []).find((e) => e.workItemId === workItemId && e.date === selectedDateStr) || null
  }


  const toggleHideWorkItem = (workItemId: string) => {
    setHiddenWorkItems((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(workItemId)) {
        newSet.delete(workItemId)
      } else {
        newSet.add(workItemId)
      }
      return newSet
    })
  }

  const saveTimeEntry = useCallback(
    async (workItem: WorkItem & { project: Project }, hours: number, notes?: string) => {
      if (!store) return
      const existing = timeEntries.find((entry) => entry.workItemId === workItem.id && entry.date === selectedDateStr)
      const expectedHours = calculateExpectedHours(workItem)
      const isModified = Math.abs(hours - expectedHours) > 0.01
      if (existing) {
        await store.updateTimeEntry(existing.id, {
          actualHours: hours,
          expectedHours,
          isModified,
          notes,
          status: workItem.status,
        })
      } else {
        const payload: TimeEntry = {
          id: crypto.randomUUID(),
          workItemId: workItem.id,
          projectId: workItem.project.id,
          assigneeId: selectedPersonId,
          date: selectedDateStr,
          expectedHours,
          actualHours: hours,
          isModified,
          notes,
          status: workItem.status,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
        await store.addTimeEntry(payload)
      }
    },
    [store, timeEntries, selectedDateStr, selectedPersonId, settings.workHoursPerDay],
  )

  const saveBulkEntries = useCallback(
    async (workItem: WorkItem & { project: Project }, entries: Array<{ date: string; hours: number }>) => {
      if (!store) return
      const existingEntries = await store.getTimeEntriesForWorkItem(workItem.id)
      const entryMap = new Map(existingEntries.map((entry) => [entry.date, entry]))
      const expectedHours = calculateExpectedHours(workItem)
      for (const entry of entries) {
        const isModified = Math.abs(entry.hours - expectedHours) > 0.01
        const existing = entryMap.get(entry.date)
        if (existing) {
          await store.updateTimeEntry(existing.id, {
            actualHours: entry.hours,
            expectedHours,
            isModified,
            status: workItem.status,
          })
        } else {
          await store.addTimeEntry({
            id: crypto.randomUUID(),
            workItemId: workItem.id,
            projectId: workItem.project.id,
            assigneeId: selectedPersonId,
            date: entry.date,
            expectedHours,
            actualHours: entry.hours,
            isModified,
            status: workItem.status,
            createdAt: new Date(),
            updatedAt: new Date(),
          })
        }
      }
    },
    [store, selectedPersonId, settings.workHoursPerDay],
  )

  const handleAddExtraWork = useCallback(
    async (projectId: string, description: string, actualHours: number) => {
      if (!store) return
      const entry: TimeEntry = {
        id: crypto.randomUUID(),
        projectId,
        assigneeId: selectedPersonId,
        date: selectedDateStr,
        expectedHours: 0,
        actualHours,
        isModified: true,
        notes: description,
        status: "EXTRA",
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      await store.addTimeEntry(entry)
      await refreshDailyEntries()
      await refreshAggregates()
    },
    [store, selectedPersonId, selectedDateStr, refreshDailyEntries, refreshAggregates],
  )

  const handleCompleteTask = useCallback(
    async (projectId: string, workItemId: string) => {
      if (!store) return
      const project = projects.find((p) => p.id === projectId)
      if (!project) return
      const workItem = project.workItems?.find((wi) => wi.id === workItemId)
      if (!workItem) return
      const nextStatus = workItem.status === "완료됨" ? undefined : "완료됨"
      await store.updateWorkItem(projectId, workItemId, { status: nextStatus })
      await refreshAggregates()
    },
    [projects, store, refreshAggregates],
  )

  const openTimeEntryDialog = (workItem: WorkItem & { project: Project }) => {
    setActiveWorkItem(workItem)
    setTimeEntryDialogOpen(true)
  }

  const openBulkEntryDialog = (workItem: WorkItem & { project: Project }) => {
    setBulkWorkItem(workItem)
    setBulkDialogOpen(true)
  }

  const handleSingleEntrySave = async (hours: number, notes?: string) => {
    if (!activeWorkItem) return
    await saveTimeEntry(activeWorkItem, hours, notes)
    await refreshDailyEntries()
    await refreshAggregates()
    setTimeEntryDialogOpen(false)
    setActiveWorkItem(null)
  }

  const handleBulkEntrySave = async (entries: Array<{ date: string; hours: number }>) => {
    if (!bulkWorkItem) return
    await saveBulkEntries(bulkWorkItem, entries)
    await refreshDailyEntries()
    await refreshAggregates()
    setBulkDialogOpen(false)
    setBulkWorkItem(null)
  }


  const groupedWorkItems = useMemo(() => {
    return projects
      .filter((p) => (p.workItems || []).some((wi) => wi.assigneeId === selectedPersonId))
      .map((project) => {
        const projectWorkItems = (project.workItems || []).filter((wi) => wi.assigneeId === selectedPersonId)
        return { project, workItems: projectWorkItems }
      })
  }, [projects, selectedPersonId])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Personal Work Management</h1>
        <div className="flex items-center gap-4">
          <Select value={selectedPersonId} onValueChange={setSelectedPersonId}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {people.map((person) => (
                <SelectItem key={person.id} value={person.id}>
                  {person.name} ({person.role})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Badge variant="outline">Selected Date: {formatDate(selectedDate)}</Badge>
        </div>
      </div>

      {/* New Horizontal Timeline Calendar */}
      <Card>
        <CardContent className="pt-6">
          <TimelineCalendar
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            projects={projects}
            selectedPersonId={selectedPersonId}
          />
        </CardContent>
      </Card>

      {/* Daily Work Assignment Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{formatDate(selectedDate)} Work Assignment</CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Total Standard Hours: {settings.workHoursPerDay}h</span>
              <Badge
                variant={workStatus === "Normal" ? "default" : workStatus === "Over" ? "destructive" : "secondary"}
              >
                {workStatus}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="rounded-md border">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="p-3 text-left text-sm font-medium">Project</th>
                    <th className="p-3 text-left text-sm font-medium">Task</th>
                    <th className="p-3 text-right text-sm font-medium">Ratio</th>
                    <th className="p-3 text-right text-sm font-medium">Expected</th>
                    <th className="p-3 text-right text-sm font-medium">Actual</th>
                    <th className="p-3 text-center text-sm font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {workItemsForDate.map((wi) => {
                    const expectedHours = calculateExpectedHours(wi)
                    const actualHours = getActualHours(wi, selectedDateStr)
                    return (
                      <tr key={wi.id} className="border-b">
                        <td className="p-3 text-sm">{wi.project.name}</td>
                        <td className="p-3 text-sm">{wi.title}</td>
                        <td className="p-3 text-right text-sm">{wi.workloadPct}%</td>
                        <td className="p-3 text-right text-sm">{expectedHours.toFixed(1)}h</td>
                        <td className="p-3 text-right text-sm">
                          {timeEntriesLoading ? <span className="text-muted-foreground">Loading...</span> : `${actualHours.toFixed(1)}h`}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Button variant="ghost" size="sm" onClick={() => openTimeEntryDialog(wi)} className="h-8 w-8 p-0">
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => openBulkEntryDialog(wi)} className="h-8 w-8 p-0">
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {extraWorkForDate.map((entry) => {
                    const project = projects.find((p) => p.id === entry.projectId)
                    return (
                      <tr key={entry.id} className="border-b bg-blue-50/50">
                        <td className="p-3 text-sm">{project?.name || "Unknown"}</td>
                        <td className="p-3 text-sm">{entry.notes}</td>
                        <td className="p-3 text-right text-sm">-</td>
                        <td className="p-3 text-right text-sm">-</td>
                        <td className="p-3 text-right text-sm">{entry.actualHours.toFixed(1)}h</td>
                        <td className="p-3 text-center">
                          <Badge>Added</Badge>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t pt-4">
              <Button variant="outline" size="sm" onClick={() => setExtraWorkDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Extra Work
              </Button>
              <div className="flex items-center gap-4 text-sm">
                <span>
                  Expected: <strong>{totalExpected.toFixed(1)}h</strong>
                </span>
                <span>
                  Actual: <strong>{totalActual.toFixed(1)}h</strong>
                </span>
                <span className="text-muted-foreground">/ {settings.workHoursPerDay}h standard</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assigned Tasks List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>My Assigned Tasks</CardTitle>
            {hiddenWorkItems.size > 0 && (
              <Button variant="outline" size="sm" onClick={() => setShowHidden(!showHidden)}>
                {showHidden ? "Hide Hidden Tasks" : `Show All Hidden Tasks (${hiddenWorkItems.size})`}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {groupedWorkItems.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No assigned tasks.</p>
          ) : (
            groupedWorkItems.map(({ project, workItems }) => {
              const visibleWorkItems = workItems.filter((wi) => {
                const isHidden = hiddenWorkItems.has(wi.id)
                return showHidden || !isHidden
              })

              if (visibleWorkItems.length === 0) return null

              return (
                <div key={project.id} className="space-y-4">
                  <h3 className="text-xl font-bold border-b-2 border-foreground pb-1 inline-block">{project.name}</h3>

                  {visibleWorkItems.map((wi) => {
                    const start = new Date(wi.start)
                    const end = new Date(wi.end)
                    const today = new Date()

                    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
                    const elapsedDays = Math.max(
                      0,
                      Math.min(Math.ceil((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1, totalDays),
                    )
                    const workDays = totalDays

                    const dailyHours = (settings.workHoursPerDay * wi.workloadPct) / 100
                    const totalAllowedHours = dailyHours * workDays
                    const expectedCumulativeHours = Math.min(
                      (totalAllowedHours * elapsedDays) / totalDays,
                      totalAllowedHours,
                    )

                    const actualCumulativeHours = workItemAggregates[wi.id] ?? 0

                    const actualPct = Math.min((actualCumulativeHours / totalAllowedHours) * 100, 100)
                    const expectedPct = Math.min((expectedCumulativeHours / totalAllowedHours) * 100, 100)
                    const isOverExpected = actualCumulativeHours > expectedCumulativeHours

                    const taskStatus = getTaskStatus(wi)
                    const statusColors = {
                      Scheduled: "bg-gray-400",
                      "In Progress": "bg-blue-500",
                      Completed: "bg-green-500",
                      Delayed: "bg-red-500",
                    }

                    return (
                      <div key={wi.id} className="bg-muted/30 rounded-lg p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <h4 className="text-lg font-semibold">{wi.title}</h4>
                            <Badge className={`${statusColors[taskStatus]} text-white`}>{taskStatus}</Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            {wi.status === "완료됨" ? (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleCompleteTask(project.id, wi.id)}
                                >
                                  Undo Completion
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => toggleHideWorkItem(wi.id)}>
                                  {hiddenWorkItems.has(wi.id) ? "Unhide" : "Hide"}
                                </Button>
                              </>
                            ) : (
                              <Button variant="outline" size="sm" onClick={() => handleCompleteTask(project.id, wi.id)}>
                                Mark Complete
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="relative pt-10">
                            {/* Expected label and arrow above the bar */}
                            <div
                              className="absolute -top-2 flex flex-col items-center transition-all duration-300"
                              style={{ left: `${expectedPct}%`, transform: "translateX(-50%)" }}
                            >
                              <span className="text-sm font-medium mb-1">Expected</span>
                              <svg width="16" height="8" viewBox="0 0 16 8" className="text-gray-600">
                                <path d="M8 8L0 0h16L8 8z" fill="currentColor" />
                              </svg>
                            </div>

                            {/* Progress bar */}
                            <div className="flex h-12 rounded-lg overflow-hidden bg-gray-200">
                              <div
                                className="bg-purple-500 flex items-center justify-center text-white font-semibold transition-all duration-500 ease-out"
                                style={{ width: `${actualPct}%` }}
                              >
                                {actualCumulativeHours > 0 && <span>{actualCumulativeHours.toFixed(0)}h</span>}
                              </div>
                              <div className="flex-1 flex items-center justify-end pr-4">
                                <span className="text-sm font-medium text-gray-600">
                                  Total {totalAllowedHours.toFixed(0)}h
                                </span>
                              </div>
                            </div>

                            <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                              <div>
                                <strong>Assigned Time</strong> = {wi.workloadPct}% × Workdays in period × Work hours ={" "}
                                {totalAllowedHours.toFixed(0)}h
                              </div>
                              <div>
                                <strong>Estimated Duration</strong> = Assigned time × Past workdays / Total workdays ={" "}
                                {expectedCumulativeHours.toFixed(0)}h
                              </div>
                              <div>
                                <strong>Actual Duration</strong> = Sum of actual hours ={" "}
                                {actualCumulativeHours.toFixed(0)}h
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      <ExtraWorkDialog
        open={extraWorkDialogOpen}
        onOpenChange={setExtraWorkDialogOpen}
        projects={projects}
        selectedDate={selectedDateStr}
        onAdd={handleAddExtraWork}
      />
      {activeWorkItem && (
        <TimeEntryDialog
          open={timeEntryDialogOpen}
          onOpenChange={(open) => {
            setTimeEntryDialogOpen(open)
            if (!open) setActiveWorkItem(null)
          }}
          workItem={activeWorkItem}
          date={selectedDateStr}
          defaultHours={calculateExpectedHours(activeWorkItem)}
          existingHours={
            timeEntries.find(
              (entry) => entry.workItemId === activeWorkItem.id && entry.date === selectedDateStr,
            )?.actualHours
          }
          existingNotes={
            timeEntries.find(
              (entry) => entry.workItemId === activeWorkItem.id && entry.date === selectedDateStr,
            )?.notes
          }
          onSave={handleSingleEntrySave}
        />
      )}
      {bulkWorkItem && (
        <BulkTimeEntryDialog
          open={bulkDialogOpen}
          onOpenChange={(open) => {
            setBulkDialogOpen(open)
            if (!open) setBulkWorkItem(null)
          }}
          workItem={bulkWorkItem}
          initialDate={selectedDateStr}
          settings={settings}
          onSubmit={handleBulkEntrySave}
        />
      )}
    </div>
  )
}
