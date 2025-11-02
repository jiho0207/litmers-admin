"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useStore } from "@/lib/hooks/use-store"
import { formatCurrency } from "@/lib/utils/format"
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState } from "react"

export function PaymentCalendar() {
  const { projects } = useStore()
  const [currentDate, setCurrentDate] = useState(new Date())

  // Get current month info
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()
  const startDayOfWeek = firstDay.getDay()

  // Calculate daily totals
  const dailyTotals = new Map<string, { paid: number; expected: number; paidCount: number; expectedCount: number }>()

  projects.forEach((project) => {
    const milestones = project.milestones || []
    milestones.forEach((milestone) => {
      if (!milestone || !milestone.dueDate) return

      const dueDate = new Date(milestone.dueDate)
      if (dueDate.getFullYear() !== year || dueDate.getMonth() !== month) return

      const dateKey = dueDate.getDate().toString()
      const current = dailyTotals.get(dateKey) || { paid: 0, expected: 0, paidCount: 0, expectedCount: 0 }

      if (milestone.paid) {
        current.paid += milestone.amount
        current.paidCount++
      } else {
        current.expected += milestone.amount
        current.expectedCount++
      }

      dailyTotals.set(dateKey, current)
    })
  })

  // Generate calendar grid
  const calendarDays = []
  for (let i = 0; i < startDayOfWeek; i++) {
    calendarDays.push(null)
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day)
  }

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  const goToToday = () => {
    setCurrentDate(new Date())
  }

  const today = new Date()
  const isToday = (day: number) => {
    return today.getFullYear() === year && today.getMonth() === month && today.getDate() === day
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Payment Calendar
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToToday}>
              Today
            </Button>
            <Button variant="outline" size="icon" onClick={goToPreviousMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium min-w-[100px] text-center">
              {new Date(year, month).toLocaleDateString("en-US", { year: "numeric", month: "long" })}
            </span>
            <Button variant="outline" size="icon" onClick={goToNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Legend */}
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-green-500" />
              <span className="text-muted-foreground">Paid</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-yellow-500" />
              <span className="text-muted-foreground">Expected</span>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-2">
            {/* Day headers */}
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                {day}
              </div>
            ))}

            {/* Calendar days */}
            {calendarDays.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="aspect-square" />
              }

              const totals = dailyTotals.get(day.toString())
              const hasPayments = totals && (totals.paid > 0 || totals.expected > 0)

              return (
                <div
                  key={day}
                  className={`
                    aspect-square border rounded-lg p-1 flex flex-col
                    ${isToday(day) ? "border-primary bg-primary/5" : "border-border"}
                    ${hasPayments ? "bg-muted/30" : ""}
                  `}
                >
                  <div className={`text-xs font-medium ${isToday(day) ? "text-primary" : "text-foreground"}`}>
                    {day}
                  </div>
                  {totals && (
                    <div className="flex-1 flex flex-col gap-0.5 mt-1">
                      {totals.paid > 0 && (
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
                          <span className="text-[10px] font-medium text-green-700 truncate">
                            {formatCurrency(totals.paid)}
                          </span>
                        </div>
                      )}
                      {totals.expected > 0 && (
                        <div className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 flex-shrink-0" />
                          <span className="text-[10px] font-medium text-yellow-700 truncate">
                            {formatCurrency(totals.expected)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Monthly Summary */}
          <div className="border-t pt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Paid This Month</p>
              <p className="text-lg font-semibold text-green-700">
                {formatCurrency(Array.from(dailyTotals.values()).reduce((sum, t) => sum + t.paid, 0))}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Expected This Month</p>
              <p className="text-lg font-semibold text-yellow-700">
                {formatCurrency(Array.from(dailyTotals.values()).reduce((sum, t) => sum + t.expected, 0))}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
