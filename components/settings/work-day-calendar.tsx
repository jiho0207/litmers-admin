"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface WorkDayCalendarProps {
  selectedDays: string[]
  onDaysChange: (days: string[], monthKey: string) => void // monthKey 추가
  onMonthChange?: (monthKey: string) => void // 월 변경 시 콜백
}

export function WorkDayCalendar({ selectedDays, onDaysChange, onMonthChange }: WorkDayCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date())

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()
  const startingDayOfWeek = firstDay.getDay()

  const monthNames = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"]
  const dayNames = ["일", "월", "화", "수", "목", "금", "토"]

  const goToPreviousMonth = () => {
    const newDate = new Date(year, month - 1, 1)
    setCurrentDate(newDate)
    const newMonthKey = `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, "0")}`
    onMonthChange?.(newMonthKey)
  }

  const goToNextMonth = () => {
    const newDate = new Date(year, month + 1, 1)
    setCurrentDate(newDate)
    const newMonthKey = `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, "0")}`
    onMonthChange?.(newMonthKey)
  }

  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`

  const toggleDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    if (selectedDays.includes(dateStr)) {
      onDaysChange(selectedDays.filter((d) => d !== dateStr), monthKey)
    } else {
      onDaysChange([...selectedDays, dateStr], monthKey)
    }
  }

  const selectAllWeekdays = () => {
    const weekdays: string[] = []
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day)
      const dayOfWeek = date.getDay()
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
        weekdays.push(dateStr)
      }
    }
    onDaysChange(weekdays, monthKey)
  }

  const clearAll = () => {
    onDaysChange([], monthKey)
  }

  const days = []
  for (let i = 0; i < startingDayOfWeek; i++) {
    days.push(<div key={`empty-${i}`} className="aspect-square" />)
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    const isSelected = selectedDays.includes(dateStr)
    const date = new Date(year, month, day)
    const isWeekend = date.getDay() === 0 || date.getDay() === 6

    days.push(
      <button
        key={day}
        type="button"
        onClick={() => toggleDay(day)}
        className={cn(
          "aspect-square rounded-md text-sm transition-colors",
          "hover:bg-accent hover:text-accent-foreground",
          isSelected && "bg-primary text-primary-foreground hover:bg-primary/90",
          isWeekend && !isSelected && "text-muted-foreground",
        )}
      >
        {day}
      </button>,
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button type="button" variant="outline" size="icon" onClick={goToPreviousMonth}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="text-sm font-medium">
          {year}년 {monthNames[month]}
        </div>
        <Button type="button" variant="outline" size="icon" onClick={goToNextMonth}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {dayNames.map((day) => (
          <div key={day} className="text-center text-xs font-medium text-muted-foreground">
            {day}
          </div>
        ))}
        {days}
      </div>

      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={selectAllWeekdays} className="flex-1 bg-transparent">
          평일 선택
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={clearAll} className="flex-1 bg-transparent">
          전체 해제
        </Button>
      </div>

      <div className="text-sm text-muted-foreground">
        선택된 근무일:{" "}
        {selectedDays.filter((d) => d.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`)).length}일
      </div>
    </div>
  )
}
