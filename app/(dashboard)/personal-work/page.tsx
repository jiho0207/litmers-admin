"use client"

import { useState, useMemo, useEffect } from "react"
import { useStore } from "@/lib/hooks/use-store"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { dataStore } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Plus, Pencil, Check, X } from "lucide-react"
import { formatDate } from "@/lib/utils/format"
import { ExtraWorkDialog } from "@/components/personal-work/extra-work-dialog"
import { TimelineCalendar } from "@/components/personal-work/timeline-calendar"
import type { TimeEntry, WorkItem, WorkItemActual } from "@/lib/types"

export default function PersonalWorkPage() {
  const { projects, people, timeEntries } = useStore()
  const { settings: remoteSettings } = useSettings()
  const settings =
    remoteSettings ??
    dataStore.settings ?? {
      projectTypes: [],
      devModes: [],
      tags: [],
      workHoursPerDay: 8,
      workDaysThisMonth: [],
    }
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedPersonId, setSelectedPersonId] = useState<string>("person-1")
  const [extraWorkDialogOpen, setExtraWorkDialogOpen] = useState(false)
  const [editingRowId, setEditingRowId] = useState<string | null>(null)
  const [editingValue, setEditingValue] = useState<number>(0)
  const [hiddenWorkItems, setHiddenWorkItems] = useState<Set<string>>(new Set())
  const [showHidden, setShowHidden] = useState(false)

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
    const actual = (workItem.actuals || []).find((a) => a.date === dateStr)
    return actual?.hours || 0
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

  const myWorkItems = useMemo(() => {
    return projects.flatMap((project) =>
      (project.workItems || []).filter((wi) => wi.assigneeId === selectedPersonId).map((wi) => ({ ...wi, project })),
    )
  }, [projects, selectedPersonId])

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
    return (timeEntries || []).filter(
      (e) => e.assigneeId === selectedPersonId && e.date === dateStr && e.status === "추가됨",
    )
  }, [timeEntries, selectedPersonId, selectedDate])

  const selectedDateStr = useMemo(() => formatDate(selectedDate).split(" ")[0], [selectedDate])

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

  const handleTimeEntryUpdate = (workItemId: string, actualHours: number) => {
    const existingEntry = getTimeEntry(workItemId)
    const workItem = myWorkItems.find((wi) => wi.id === workItemId)

    if (!workItem) return

    const expectedHours = calculateExpectedHours(workItem)

    if (existingEntry) {
      dataStore.updateTimeEntry(existingEntry.id, {
        actualHours,
        isModified: true,
        updatedAt: new Date(),
      })
    } else {
      const newEntry: TimeEntry = {
        id: `time-${Date.now()}-${Math.random()}`,
        workItemId,
        projectId: workItem.project.id,
        assigneeId: selectedPersonId,
        date: selectedDateStr,
        expectedHours,
        actualHours,
        isModified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      dataStore.addTimeEntry(newEntry)
    }
  }

  const handleAddExtraWork = (projectId: string, description: string, actualHours: number) => {
    const project = projects.find((p) => p.id === projectId)

    if (!project) return

    const newEntry: TimeEntry = {
      id: `time-${Date.now()}-${Math.random()}`,
      workItemId: `extra-${Date.now()}`,
      projectId,
      assigneeId: selectedPersonId,
      date: selectedDateStr,
      expectedHours: 0,
      actualHours,
      isModified: false,
      notes: description,
      status: "추가됨",
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    dataStore.addTimeEntry(newEntry)
  }

  const handleStartEdit = (workItemId: string, currentValue: number) => {
    setEditingRowId(workItemId)
    setEditingValue(currentValue)
  }

  const handleSaveEdit = (workItemId: string) => {
    const workItem = myWorkItems.find((wi) => wi.id === workItemId)
    if (!workItem) {
      console.log("[v0] Work item not found:", workItemId)
      return
    }

    console.log("[v0] Saving actual hours:", {
      workItemId,
      projectId: workItem.project.id,
      date: selectedDateStr,
      hours: editingValue,
    })

    handleActualHoursUpdate(workItem.project.id, workItemId, editingValue)
    setEditingRowId(null)

    setTimeout(() => {
      const updatedProject = projects.find((p) => p.id === workItem.project.id)
      const updatedWorkItem = updatedProject?.workItems?.find((wi) => wi.id === workItemId)
      console.log("[v0] Updated actuals after save:", updatedWorkItem?.actuals)
      console.log(
        "[v0] Progress bar should now show:",
        (updatedWorkItem?.actuals || [])
          .filter((a) => new Date(a.date) <= new Date())
          .reduce((sum, a) => sum + a.hours, 0),
      )
    }, 100)
  }

  const handleCancelEdit = () => {
    setEditingRowId(null)
    setEditingValue(0)
  }

  const handleCompleteTask = (projectId: string, workItemId: string) => {
    const project = projects.find((p) => p.id === projectId)
    if (!project) return

    const workItemIndex = (project.workItems || []).findIndex((wi) => wi.id === workItemId)
    if (workItemIndex === -1) return

    const updatedWorkItems = [...(project.workItems || [])]
    const currentStatus = updatedWorkItems[workItemIndex].status

    updatedWorkItems[workItemIndex] = {
      ...updatedWorkItems[workItemIndex],
      status: currentStatus === "완료됨" ? undefined : "완료됨",
    }

    dataStore.updateProject(projectId, { workItems: updatedWorkItems })
  }

  const handleActualHoursUpdate = (projectId: string, workItemId: string, hours: number) => {
    const project = projects.find((p) => p.id === projectId)
    if (!project) {
      console.log("[v0] Project not found:", projectId)
      return
    }

    const workItemIndex = (project.workItems || []).findIndex((wi) => wi.id === workItemId)
    if (workItemIndex === -1) {
      console.log("[v0] Work item not found in project:", workItemId)
      return
    }

    const workItem = project.workItems![workItemIndex]
    const actuals = workItem.actuals || []
    const actualIndex = actuals.findIndex((a) => a.date === selectedDateStr)

    let updatedActuals: WorkItemActual[]
    if (actualIndex !== -1) {
      updatedActuals = [...actuals]
      updatedActuals[actualIndex] = { ...updatedActuals[actualIndex], hours }
      console.log("[v0] Updated existing actual:", updatedActuals[actualIndex])
    } else {
      updatedActuals = [...actuals, { date: selectedDateStr, hours }]
      console.log("[v0] Added new actual:", { date: selectedDateStr, hours })
    }

    const updatedWorkItems = [...(project.workItems || [])]
    updatedWorkItems[workItemIndex] = {
      ...updatedWorkItems[workItemIndex],
      actuals: updatedActuals,
    }

    console.log("[v0] Updating project with new work items, total actuals:", updatedActuals.length)
    console.log(
      "[v0] Cumulative hours should be:",
      updatedActuals.filter((a) => new Date(a.date) <= new Date()).reduce((sum, a) => sum + a.hours, 0),
    )

    dataStore.updateProject(project.id, { workItems: updatedWorkItems })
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

  useEffect(() => {
    const dateStr = formatDate(selectedDate).split(" ")[0]

    // Get work items for this date
    const itemsForDate = myWorkItems.filter((wi) => {
      const start = new Date(wi.start)
      const end = new Date(wi.end)
      const selected = new Date(selectedDate)
      return selected >= start && selected <= end
    })

    itemsForDate.forEach((wi) => {
      const project = projects.find((p) => p.id === wi.project.id)
      if (!project) return

      const workItemIndex = (project.workItems || []).findIndex((item) => item.id === wi.id)
      if (workItemIndex === -1) return

      const actuals = wi.actuals || []
      const existingActual = actuals.find((a) => a.date === dateStr)

      if (!existingActual) {
        const expectedHours = (settings.workHoursPerDay * wi.workloadPct) / 100
        const newActual: WorkItemActual = {
          date: dateStr,
          hours: expectedHours,
        }

        const updatedWorkItems = [...(project.workItems || [])]
        updatedWorkItems[workItemIndex] = {
          ...updatedWorkItems[workItemIndex],
          actuals: [...actuals, newActual],
        }

        dataStore.updateProject(project.id, { workItems: updatedWorkItems })
      }
    })
  }, [selectedDate, myWorkItems, projects, settings.workHoursPerDay])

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
                    const isEditing = editingRowId === wi.id

                    return (
                      <tr key={wi.id} className="border-b">
                        <td className="p-3 text-sm">{wi.project.name}</td>
                        <td className="p-3 text-sm">{wi.title}</td>
                        <td className="p-3 text-right text-sm">{wi.workloadPct}%</td>
                        <td className="p-3 text-right text-sm">{expectedHours.toFixed(1)}h</td>
                        <td className="p-3 text-right">
                          {isEditing ? (
                            <Input
                              type="number"
                              step="0.1"
                              min="0"
                              value={editingValue}
                              onChange={(e) => setEditingValue(Number.parseFloat(e.target.value) || 0)}
                              className="w-20 text-right"
                              autoFocus
                            />
                          ) : (
                            <span className="text-sm">{actualHours.toFixed(1)}h</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {isEditing ? (
                            <div className="flex items-center justify-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSaveEdit(wi.id)}
                                className="h-8 w-8 p-0"
                              >
                                <Check className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={handleCancelEdit} className="h-8 w-8 p-0">
                                <X className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleStartEdit(wi.id, actualHours)}
                              className="h-8 w-8 p-0"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}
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

                    const actualCumulativeHours = (wi.actuals || [])
                      .filter((a) => new Date(a.date) <= today)
                      .reduce((sum, a) => sum + a.hours, 0)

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
    </div>
  )
}
