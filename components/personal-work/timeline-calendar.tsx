"use client"

import { useMemo, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { formatDate } from "@/lib/utils/format"
import type { Project, WorkItem } from "@/lib/types"

type CalendarView = "week" | "month"

interface TimelineCalendarProps {
  selectedDate: Date
  onDateChange: (date: Date) => void
  projects: Project[]
  selectedPersonId: string
}

export function TimelineCalendar({ selectedDate, onDateChange, projects, selectedPersonId }: TimelineCalendarProps) {
  const [view, setView] = useState<CalendarView>("week")
  const [currentDate, setCurrentDate] = useState(selectedDate)

  // Get work items for selected person with project info
  const myWorkItems = useMemo(() => {
    return projects.flatMap((project) =>
      (project.workItems || [])
        .filter((wi) => wi.assigneeId === selectedPersonId)
        .map((wi) => ({
          ...wi,
          project,
        })),
    )
  }, [projects, selectedPersonId])

  // Use accent color for all work item bars
  // Removed projectColors - using accent color instead

  // Week view: Get all 7 days (Mon-Sun) including weekends
  const weekDays = useMemo(() => {
    const start = new Date(currentDate)
    const day = start.getDay()
    const diff = start.getDate() - day + (day === 0 ? -6 : 1) // Adjust to Monday
    const monday = new Date(start.setDate(diff))

    const days: Date[] = []
    for (let i = 0; i < 7; i++) {
      // 7 days including weekend
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      days.push(date)
    }
    return days
  }, [currentDate])

  // Month view: Get all days in the current month
  const monthDays = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startDate = new Date(firstDay)
    const dayOfWeek = startDate.getDay()
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek // Adjust to Monday
    startDate.setDate(firstDay.getDate() + diff)

    const days: (Date | null)[] = []
    const endDate = new Date(lastDay)
    endDate.setDate(lastDay.getDate() + (6 - lastDay.getDay()))

    const current = new Date(startDate)
    while (current <= endDate) {
      if (current.getMonth() === month) {
        days.push(new Date(current))
      } else {
        days.push(null) // Days outside current month
      }
      current.setDate(current.getDate() + 1)
    }
    return days
  }, [currentDate])

  // Calculate task bars for week view
  const weekTaskBars = useMemo(() => {
    const bars: Array<{
      workItem: WorkItem & { project: Project }
      startCol: number
      span: number
      row: number
    }> = []

    const sortedItems = [...myWorkItems].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())

    sortedItems.forEach((wi) => {
      const start = new Date(wi.start)
      const end = new Date(wi.end)

      // Find which columns this task spans
      let startCol = -1
      let endCol = -1

      weekDays.forEach((day, idx) => {
        const dayStart = new Date(day)
        dayStart.setHours(0, 0, 0, 0)
        const dayEnd = new Date(day)
        dayEnd.setHours(23, 59, 59, 999)

        if (start <= dayEnd && end >= dayStart) {
          if (startCol === -1) startCol = idx
          endCol = idx
        }
      })

      if (startCol !== -1 && endCol !== -1) {
        // Find available row (avoid overlaps)
        let row = 0
        let foundRow = false
        while (!foundRow) {
          const overlaps = bars.some((bar) => {
            if (bar.row !== row) return false
            const barEnd = bar.startCol + bar.span - 1
            return !(endCol < bar.startCol || startCol > barEnd)
          })
          if (!overlaps) {
            foundRow = true
          } else {
            row++
          }
        }

        bars.push({
          workItem: wi,
          startCol,
          span: endCol - startCol + 1,
          row,
        })
      }
    })

    return bars
  }, [myWorkItems, weekDays])

  // Calculate task bars for month view
  const monthTaskBars = useMemo(() => {
    const bars: Array<{
      workItem: WorkItem & { project: Project }
      startCol: number
      span: number
      row: number
    }> = []

    const sortedItems = [...myWorkItems].sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
    const weeks: (Date | null)[][] = []
    for (let i = 0; i < monthDays.length; i += 7) {
      weeks.push(monthDays.slice(i, i + 7))
    }

    weeks.forEach((week, weekIdx) => {
      sortedItems.forEach((wi) => {
        const start = new Date(wi.start)
        const end = new Date(wi.end)

        // Find which columns this task spans in this week
        let startCol = -1
        let endCol = -1

        week.forEach((day, idx) => {
          if (!day) return
          const dayStart = new Date(day)
          dayStart.setHours(0, 0, 0, 0)
          const dayEnd = new Date(day)
          dayEnd.setHours(23, 59, 59, 999)

          if (start <= dayEnd && end >= dayStart) {
            if (startCol === -1) startCol = idx
            endCol = idx
          }
        })

        if (startCol !== -1 && endCol !== -1) {
          // Find available row (avoid overlaps)
          let row = 0
          let foundRow = false
          while (!foundRow) {
            const overlaps = bars.some((bar) => {
              if (bar.row !== row || Math.floor(bar.startCol / 7) !== weekIdx) return false
              const barStartCol = bar.startCol % 7
              const barEnd = barStartCol + bar.span - 1
              return !(endCol < barStartCol || startCol > barEnd)
            })
            if (!overlaps) {
              foundRow = true
            } else {
              row++
            }
          }

          bars.push({
            workItem: wi,
            startCol: weekIdx * 7 + startCol,
            span: endCol - startCol + 1,
            row,
          })
  }
      })
    })

    return bars
  }, [myWorkItems, monthDays])

  const maxWeekRows = Math.max(...weekTaskBars.map((b) => b.row), 0) + 1
  const maxMonthRows = Math.max(...monthTaskBars.map((b) => b.row), 0) + 1

  // Handle date navigation
  const handleNavigate = useCallback(
    (direction: "prev" | "next" | "today") => {
      if (direction === "today") {
        const today = new Date()
        setCurrentDate(today)
        if (view === "week") {
          const day = today.getDay()
          const diff = today.getDate() - day + (day === 0 ? -6 : 1)
          const monday = new Date(today)
          monday.setDate(diff)
          setCurrentDate(monday)
        } else {
          setCurrentDate(today)
        }
        onDateChange(today)
        return
      }

      const newDate = new Date(currentDate)
      if (view === "week") {
        newDate.setDate(newDate.getDate() + (direction === "next" ? 7 : -7))
      } else {
        newDate.setMonth(newDate.getMonth() + (direction === "next" ? 1 : -1))
      }
      setCurrentDate(newDate)
    },
    [currentDate, view, onDateChange],
  )

  // Handle view change
  const handleViewChange = useCallback(
    (newView: CalendarView) => {
      setView(newView)
      if (newView === "week") {
        // Set to Monday of current week
        const day = currentDate.getDay()
        const diff = currentDate.getDate() - day + (day === 0 ? -6 : 1)
        const monday = new Date(currentDate)
        monday.setDate(diff)
        setCurrentDate(monday)
      }
    },
    [currentDate],
  )

  const isSelectedDate = (date: Date) => {
    const d1 = new Date(date)
    const d2 = new Date(selectedDate)
    d1.setHours(0, 0, 0, 0)
    d2.setHours(0, 0, 0, 0)
    return d1.getTime() === d2.getTime()
  }

  const isToday = (date: Date) => {
    const today = new Date()
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    )
  }

  const startDateStr = formatDate(weekDays[0])
  const endDateStr = formatDate(weekDays[6])

  // Update currentDate when selectedDate changes externally
  useMemo(() => {
    if (view === "week") {
      const day = selectedDate.getDay()
      const diff = selectedDate.getDate() - day + (day === 0 ? -6 : 1)
      const monday = new Date(selectedDate)
      monday.setDate(diff)
      setCurrentDate(monday)
    } else {
      setCurrentDate(selectedDate)
    }
  }, [selectedDate, view])

  return (
    <div className="space-y-4">
      {/* Header with view selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Calendar</h2>
        <div className="flex items-center gap-2">
          <Select value={view} onValueChange={(value) => handleViewChange(value as CalendarView)}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Weekly</SelectItem>
              <SelectItem value="month">Monthly</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon" onClick={() => handleNavigate("prev")}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleNavigate("next")}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleNavigate("today")}>
            Today
          </Button>
        </div>
      </div>

      {view === "week" ? (
      <div className="space-y-2">
          {/* Week header */}
          <div className="flex items-center justify-center text-sm font-medium text-muted-foreground mb-2">
            {startDateStr} ~ {endDateStr}
          </div>

        {/* Day headers and date boxes */}
          <div className="grid grid-cols-7 gap-2">
            {["월", "화", "수", "목", "금", "토", "일"].map((day, idx) => {
            const dayDate = weekDays[idx]
            const isSelected = isSelectedDate(dayDate)
              const isWeekend = idx >= 5

            return (
              <div key={day} className="space-y-2">
                <div className="text-center text-sm font-medium text-muted-foreground">{day}</div>
                <button
                  onClick={() => onDateChange(dayDate)}
                  className={`w-full rounded-lg h-16 flex items-center justify-center text-2xl font-semibold transition-colors ${
                      isSelected
                        ? "bg-black text-white"
                        : isWeekend
                          ? "bg-muted/50 text-muted-foreground hover:bg-muted/70"
                          : "bg-muted text-foreground hover:bg-muted/80"
                  }`}
                >
                  {dayDate.getDate()}
                </button>
              </div>
            )
          })}
        </div>

        {/* Task bars */}
          <div className="relative" style={{ minHeight: `${maxWeekRows * 48}px` }}>
            <div className="grid grid-cols-7 gap-2 absolute inset-0">
            {weekDays.map((_, idx) => (
              <div key={idx} className="border-r border-border last:border-r-0" />
            ))}
          </div>

            {weekTaskBars.map((bar, idx) => {
            const { workItem, startCol, span, row } = bar
              const left = `${(startCol / 7) * 100}%`
              const width = `calc(${(span / 7) * 100}% - 8px)`
            const top = `${row * 48 + 8}px`

            return (
              <div
                  key={`${workItem.id}-${idx}`}
                  className="absolute border border-border rounded-md px-3 py-2 text-sm flex items-center justify-between hover:opacity-90 transition-all cursor-default bg-accent text-accent-foreground"
                style={{
                  left,
                  width,
                  top,
                  height: "32px",
                }}
                  title={`${workItem.project.name} - ${workItem.title} - ${workItem.workloadPct}%`}
              >
                  <span className="truncate font-medium">
                  {workItem.project.name} - {workItem.title} - {workItem.workloadPct}%
                </span>
              </div>
            )
          })}
        </div>
      </div>
      ) : (
        <div className="space-y-2">
          {/* Month header */}
          <div className="flex items-center justify-center text-sm font-medium text-muted-foreground mb-2">
            {currentDate.getFullYear()}년 {currentDate.getMonth() + 1}월
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 gap-2 mb-2">
            {["월", "화", "수", "목", "금", "토", "일"].map((day) => (
              <div key={day} className="text-center text-sm font-medium text-muted-foreground">
                {day}
              </div>
            ))}
          </div>

          {/* Month grid */}
          <div className="space-y-2">
            {Array.from({ length: Math.ceil(monthDays.length / 7) }).map((_, weekIdx) => {
              const week = monthDays.slice(weekIdx * 7, (weekIdx + 1) * 7)
              const weekBars = monthTaskBars.filter(
                (bar) => Math.floor(bar.startCol / 7) === weekIdx || Math.floor((bar.startCol + bar.span - 1) / 7) === weekIdx,
              )
              const maxRows = Math.max(...weekBars.map((b) => b.row), 0) + 1

              return (
                <div key={weekIdx} className="space-y-2">
                  {/* Date boxes */}
                  <div className="grid grid-cols-7 gap-2">
                    {week.map((day, dayIdx) => {
                      if (!day) {
                        return <div key={`empty-${dayIdx}`} className="h-12" />
                      }
                      const isSelected = isSelectedDate(day)
                      const isWeekend = day.getDay() === 0 || day.getDay() === 6
                      const isTodayDate = isToday(day)

                      return (
                        <div key={dayIdx} className="space-y-1">
                          <button
                            onClick={() => onDateChange(day)}
                            className={`w-full rounded-lg h-12 flex flex-col items-center justify-center transition-colors ${
                              isSelected
                                ? "bg-black text-white"
                                : isTodayDate
                                  ? "bg-primary/10 text-primary font-semibold"
                                  : isWeekend
                                    ? "bg-muted/50 text-muted-foreground hover:bg-muted/70"
                                    : "bg-muted text-foreground hover:bg-muted/80"
                            }`}
                          >
                            <span className="text-xs font-medium mb-0.5">
                              {["일", "월", "화", "수", "목", "금", "토"][day.getDay()]}
                            </span>
                            <span className="text-lg font-semibold">{day.getDate()}</span>
                          </button>
                        </div>
                      )
                    })}
                  </div>

                  {/* Task bars for this week */}
                  {weekBars.length > 0 && (
                    <div className="relative" style={{ minHeight: `${maxRows * 48}px` }}>
                      <div className="grid grid-cols-7 gap-2 absolute inset-0">
                        {week.map((_, idx) => (
                          <div key={idx} className="border-r border-border last:border-r-0" />
                        ))}
                      </div>

                      {weekBars.map((bar, barIdx) => {
                        const { workItem, startCol, span, row } = bar
                        const weekStartCol = startCol % 7
                        const left = `${(weekStartCol / 7) * 100}%`
                        const width = `calc(${(span / 7) * 100}% - 8px)`
                        const top = `${row * 48 + 8}px`

                        return (
                          <div
                            key={`${workItem.id}-${weekIdx}-${barIdx}`}
                            className="absolute border border-border rounded-md px-2 py-1 text-xs flex items-center justify-between hover:opacity-90 transition-all cursor-default bg-accent text-accent-foreground"
                            style={{
                              left,
                              width,
                              top,
                              height: "28px",
                            }}
                            title={`${workItem.project.name} - ${workItem.title} - ${workItem.workloadPct}%`}
                          >
                            <span className="truncate font-medium text-[11px]">
                              {workItem.project.name} - {workItem.title} - {workItem.workloadPct}%
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
