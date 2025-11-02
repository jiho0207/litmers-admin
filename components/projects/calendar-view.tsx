"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { Project } from "@/lib/types"

interface CalendarViewProps {
  projects: Project[]
  people: Array<{ id: string; name: string }>
}

export function CalendarView({ projects, people }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date())

  const { year, month, daysInMonth, firstDayOfWeek, workItemsByDay } = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const firstDayOfWeek = new Date(year, month, 1).getDay()

    // Count work items per day
    const workItemsByDay: Record<number, number> = {}

    projects.forEach((project) => {
      project.workItems.forEach((workItem) => {
        const start = new Date(workItem.start)
        const end = new Date(workItem.end)

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          if (d.getFullYear() === year && d.getMonth() === month) {
            const day = d.getDate()
            workItemsByDay[day] = (workItemsByDay[day] || 0) + 1
          }
        }
      })
    })

    return { year, month, daysInMonth, firstDayOfWeek, workItemsByDay }
  }, [currentDate, projects])

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))
  }

  const getIntensityColor = (count: number) => {
    if (count === 0) return "bg-gray-50"
    if (count <= 2) return "bg-blue-100"
    if (count <= 5) return "bg-blue-300"
    if (count <= 10) return "bg-blue-500"
    return "bg-blue-700"
  }

  const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"]
  const dayNames = ["일", "월", "화", "수", "목", "금", "토"]

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>
            {year}년 {monthNames[month]}
          </CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={handlePrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={handleNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-2">
          {dayNames.map((day) => (
            <div key={day} className="text-center text-xs font-medium text-muted-foreground p-2">
              {day}
            </div>
          ))}

          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1
            const count = workItemsByDay[day] || 0
            return (
              <div
                key={day}
                className={`aspect-square rounded-lg border border-border p-2 text-center ${getIntensityColor(count)}`}
              >
                <div className="text-sm font-medium">{day}</div>
                {count > 0 && <div className="text-xs mt-1">{count}개</div>}
              </div>
            )
          })}
        </div>

        <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
          <span>작업 밀집도:</span>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-gray-50 border border-border" />
            <span>없음</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-blue-100" />
            <span>낮음</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-blue-300" />
            <span>보통</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-blue-500" />
            <span>높음</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-blue-700" />
            <span>매우 높음</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
