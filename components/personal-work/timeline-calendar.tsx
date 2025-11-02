"use client"

import { useMemo } from "react"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { formatDate } from "@/lib/utils/format"
import type { Project, WorkItem } from "@/lib/types"

interface TimelineCalendarProps {
  selectedDate: Date
  onDateChange: (date: Date) => void
  projects: Project[]
  selectedPersonId: string
}

export function TimelineCalendar({ selectedDate, onDateChange, projects, selectedPersonId }: TimelineCalendarProps) {
  const weekDays = useMemo(() => {
    const start = new Date(selectedDate)
    const day = start.getDay()
    const diff = start.getDate() - day + (day === 0 ? -6 : 1) // Adjust to Monday
    const monday = new Date(start.setDate(diff))

    const days: Date[] = []
    for (let i = 0; i < 5; i++) {
      // Only 5 days (Mon-Fri)
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      days.push(date)
    }
    return days
  }, [selectedDate])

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

  // Calculate task bar positions and widths
  const taskBars = useMemo(() => {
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

  const maxRows = Math.max(...taskBars.map((b) => b.row), 0) + 1

  const goToPreviousWeek = () => {
    const newDate = new Date(selectedDate)
    newDate.setDate(newDate.getDate() - 7)
    onDateChange(newDate)
  }

  const goToNextWeek = () => {
    const newDate = new Date(selectedDate)
    newDate.setDate(newDate.getDate() + 7)
    onDateChange(newDate)
  }

  const goToToday = () => {
    onDateChange(new Date())
  }

  const startDateStr = formatDate(weekDays[0])
  const endDateStr = formatDate(weekDays[4])

  const isSelectedDate = (date: Date) => {
    const d1 = new Date(date)
    const d2 = new Date(selectedDate)
    d1.setHours(0, 0, 0, 0)
    d2.setHours(0, 0, 0, 0)
    return d1.getTime() === d2.getTime()
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Weekly Calendar</h2>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={goToPreviousWeek}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium min-w-[240px] text-center">
            {startDateStr} ~ {endDateStr}
          </span>
          <Button variant="ghost" size="icon" onClick={goToNextWeek}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={goToToday}>
            today
          </Button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="space-y-2">
        {/* Day headers and date boxes */}
        <div className="grid grid-cols-5 gap-2">
          {["월", "화", "수", "목", "금"].map((day, idx) => {
            const dayDate = weekDays[idx]
            const isSelected = isSelectedDate(dayDate)

            return (
              <div key={day} className="space-y-2">
                <div className="text-center text-sm font-medium text-muted-foreground">{day}</div>
                <button
                  onClick={() => onDateChange(dayDate)}
                  className={`w-full rounded-lg h-16 flex items-center justify-center text-2xl font-semibold transition-colors ${
                    isSelected ? "bg-black text-white" : "bg-muted text-foreground hover:bg-muted/80"
                  }`}
                >
                  {dayDate.getDate()}
                </button>
              </div>
            )
          })}
        </div>

        {/* Task bars */}
        <div className="relative" style={{ minHeight: `${maxRows * 48}px` }}>
          <div className="grid grid-cols-5 gap-2 absolute inset-0">
            {weekDays.map((_, idx) => (
              <div key={idx} className="border-r border-border last:border-r-0" />
            ))}
          </div>

          {taskBars.map((bar, idx) => {
            const { workItem, startCol, span, row } = bar
            const left = `${(startCol / 5) * 100}%`
            const width = `calc(${(span / 5) * 100}% - 8px)`
            const top = `${row * 48 + 8}px`

            return (
              <div
                key={idx}
                className="absolute bg-muted border border-border rounded-md px-3 py-2 text-sm flex items-center justify-between hover:bg-muted/80 transition-colors"
                style={{
                  left,
                  width,
                  top,
                  height: "32px",
                }}
              >
                <span className="truncate">
                  {workItem.project.name} - {workItem.title} - {workItem.workloadPct}%
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
