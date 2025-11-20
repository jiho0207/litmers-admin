"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useProjectsQuery } from "@/lib/hooks/api/use-projects"
import { useContractsQuery } from "@/lib/hooks/api/use-contracts"
import { formatCurrency } from "@/lib/utils/format"
import { Calendar, ChevronLeft, ChevronRight, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState, useMemo } from "react"
import { PaymentDrawer } from "./payment-drawer"
import type { Milestone } from "@/lib/types"

interface EnhancedPaymentCalendarProps {
  filteredProjects: any[]
}

export function EnhancedPaymentCalendar({ filteredProjects }: EnhancedPaymentCalendarProps) {
  const { data: projects = [] } = useProjectsQuery()
  const { data: contracts = [] } = useContractsQuery()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedPayment, setSelectedPayment] = useState<
    (Milestone & { projectId: string; projectName: string; contractId?: string }) | undefined
  >()
  const [drawerMode, setDrawerMode] = useState<"create" | "edit">("create")

  // Create a map of projectId -> contractId for quick lookup
  const projectContractMap = useMemo(() => {
    const map = new Map<string, string>()
    projects.forEach((project) => {
      const contract = contracts.find((c) => project.contractIds.includes(c.id))
      if (contract) {
        map.set(project.id, contract.id)
      }
    })
    return map
  }, [projects, contracts])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()
  const startDayOfWeek = firstDay.getDay()

  // Group payments by date
  const paymentsByDate = new Map<string, Array<Milestone & { projectId: string; projectName: string }>>()

  filteredProjects.forEach((project) => {
    if (!project || !project.milestones) return

    const milestones = project.milestones || []
    milestones.forEach((milestone: Milestone) => {
      if (!milestone || !milestone.dueDate) return

      try {
        const dueDate = new Date(milestone.dueDate)
        if (isNaN(dueDate.getTime())) return // Invalid date
        if (dueDate.getFullYear() !== year || dueDate.getMonth() !== month) return

        const dateKey = dueDate.getDate().toString()
        const payments = paymentsByDate.get(dateKey) || []
        payments.push({
          ...milestone,
          projectId: project.id,
          projectName: project.name || "이름 없음",
        })
        paymentsByDate.set(dateKey, payments)
      } catch (error) {
        console.error("[v0] Error processing milestone date:", error)
      }
    })
  })

  const calendarDays = []
  for (let i = 0; i < startDayOfWeek; i++) {
    calendarDays.push(null)
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarDays.push(day)
  }

  const goToPreviousMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const goToNextMonth = () => setCurrentDate(new Date(year, month + 1, 1))
  const goToToday = () => setCurrentDate(new Date())

  const today = new Date()
  const isToday = (day: number) => today.getFullYear() === year && today.getMonth() === month && today.getDate() === day

  const handleAddPayment = () => {
    setSelectedPayment(undefined)
    setDrawerMode("create")
    setDrawerOpen(true)
  }

  const handleEditPayment = (payment: Milestone & { projectId: string; projectName: string }) => {
    const contractId = projectContractMap.get(payment.projectId)
    setSelectedPayment({ ...payment, contractId })
    setDrawerMode("edit")
    setDrawerOpen(true)
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-4 w-4" />
              입금 캘린더
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="default" size="sm" onClick={handleAddPayment}>
                <Plus className="h-4 w-4 mr-1" />
                입금 추가
              </Button>
              <Button variant="outline" size="sm" onClick={goToToday}>
                오늘
              </Button>
              <Button variant="outline" size="icon" onClick={goToPreviousMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium min-w-[100px] text-center">
                {year}년 {month + 1}월
              </span>
              <Button variant="outline" size="icon" onClick={goToNextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-2">
              {["일", "월", "화", "수", "목", "금", "토"].map((day) => (
                <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
                  {day}
                </div>
              ))}

              {calendarDays.map((day, idx) => {
                if (day === null) {
                  return <div key={`empty-${idx}`} className="min-h-[100px]" />
                }

                const payments = paymentsByDate.get(day.toString()) || []

                return (
                  <div
                    key={day}
                    className={`
                      min-h-[100px] border rounded-lg p-2 flex flex-col
                      ${isToday(day) ? "border-primary bg-primary/5" : "border-border"}
                    `}
                  >
                    <div className={`text-xs font-medium mb-1 ${isToday(day) ? "text-primary" : "text-foreground"}`}>
                      {day}
                    </div>
                    <div className="flex-1 space-y-1 overflow-y-auto">
                      {payments.map((payment) => (
                        <button
                          key={payment.id}
                          onClick={() => handleEditPayment(payment)}
                          className="w-full text-left p-1.5 rounded text-[10px] hover:opacity-80 transition-opacity"
                          style={{
                            backgroundColor: payment.paid ? "#22C55E" : "#F59E0B",
                            color: "white",
                          }}
                        >
                          <div className="flex items-start gap-1">
                            <span className="flex-shrink-0">{payment.paid ? "●" : "○"}</span>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">{payment.projectName}</div>
                              <div className="truncate">
                                {formatCurrency(payment.amount)} – {payment.kind}
                              </div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <PaymentDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        payment={selectedPayment}
        projects={projects}
        mode={drawerMode}
      />
    </>
  )
}
