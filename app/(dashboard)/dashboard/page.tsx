"use client"

import { useEffect, useState } from "react"
import { FileText, DollarSign, AlertCircle, Users } from "lucide-react"
import { KPICard } from "@/components/dashboard/kpi-card"
import { EnhancedPaymentCalendar } from "@/components/dashboard/enhanced-payment-calendar"
import { SettlementList } from "@/components/dashboard/settlement-list"
import { RecentAuditLog } from "@/components/dashboard/recent-audit-log"
import { ResourceAllocationView } from "@/components/projects/resource-allocation-view"
import { DashboardFilters } from "@/components/dashboard/dashboard-filters"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useStore } from "@/lib/hooks/use-store"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { formatCurrency } from "@/lib/utils/format"
import { seedData } from "@/lib/seed-data"

export default function DashboardPage() {
  const { projects, people } = useStore()
  const { settings } = useSettings()

  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    to: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0),
  })
  const [selectedProjects, setSelectedProjects] = useState<string[]>([])
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [selectedPM, setSelectedPM] = useState("all")

  useEffect(() => {
    if (projects.length === 0) {
      seedData()
    }
  }, [projects.length])

  const filteredProjects = projects.filter((p) => {
    if (!p) return false
    if (selectedProjects.length > 0 && !selectedProjects.includes(p.id)) return false
    if (selectedStatus !== "all" && p.status !== selectedStatus) return false
    if (selectedPM !== "all" && p.pmOwnerId !== selectedPM) return false

    // Filter by date range (check if project has any milestones in range)
    if (!p.milestones || p.milestones.length === 0) {
      return selectedProjects.length === 0 // Include projects without milestones if no specific project filter
    }

    const hasPaymentInRange = p.milestones.some((m) => {
      if (!m || !m.dueDate) return false
      try {
        const dueDate = new Date(m.dueDate)
        if (isNaN(dueDate.getTime())) return false // Invalid date
        return dueDate >= dateRange.from && dueDate <= dateRange.to
      } catch {
        return false
      }
    })

    return hasPaymentInRange || selectedProjects.length === 0
  })

  const activeProjects = filteredProjects.filter((p) => p && p.status === "진행").length

  const recentContractAmount = filteredProjects.reduce((sum, p) => sum + (p?.amount || 0), 0)

  const totalUnpaid = filteredProjects
    .flatMap((p) => p?.milestones || [])
    .filter((m) => m && !m.paid && typeof m.amount === "number")
    .reduce((sum, m) => sum + m.amount, 0)

  const paymentsInRange = filteredProjects
    .flatMap((p) => p?.milestones || [])
    .filter((m) => {
      if (!m || m.paid || !m.dueDate || typeof m.amount !== "number") return false
      try {
        const dueDate = new Date(m.dueDate)
        if (isNaN(dueDate.getTime())) return false
        return dueDate >= dateRange.from && dueDate <= dateRange.to
      } catch {
        return false
      }
    })
    .reduce((sum, m) => sum + m.amount, 0)

  const today = new Date()
  const fourWeeksFromNow = new Date(today)
  fourWeeksFromNow.setDate(today.getDate() + 28)

  const activeWorkItems = filteredProjects.flatMap((p) =>
    (p?.workItems || []).filter((w) => {
      if (!w || !w.start || !w.end) return false
      try {
        const start = new Date(w.start)
        const end = new Date(w.end)
        if (isNaN(start.getTime()) || isNaN(end.getTime())) return false
        return start <= fourWeeksFromNow && end >= today
      } catch {
        return false
      }
    }),
  )

  const totalWorkload = activeWorkItems.reduce((sum, w) => sum + (w?.workloadPct || 0), 0)
  const avgWorkload = activeWorkItems.length > 0 ? totalWorkload / activeWorkItems.length : 0
  const availabilityRate = Math.max(0, 100 - avgWorkload)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Manager Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">View key metrics and resource status</p>
      </div>

      <Tabs defaultValue="project" className="space-y-6">
        <TabsList>
          <TabsTrigger value="project">Project Dashboard</TabsTrigger>
          <TabsTrigger value="resource">Resource Dashboard</TabsTrigger>
        </TabsList>

        <TabsContent value="project" className="space-y-6">
          <DashboardFilters
            projects={projects}
            people={people}
            dateRange={dateRange}
            selectedProjects={selectedProjects}
            selectedStatus={selectedStatus}
            selectedPM={selectedPM}
            onDateRangeChange={setDateRange}
            onProjectsChange={setSelectedProjects}
            onStatusChange={setSelectedStatus}
            onPMChange={setSelectedPM}
          />

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <KPICard
              title="Active Projects"
              value={activeProjects}
              icon={FileText}
              description="Currently in progress"
            />
            <KPICard
              title="Total Contract Price"
              value={formatCurrency(recentContractAmount)}
              icon={DollarSign}
              description="Selected projects"
            />
            <KPICard
              title="Total Unpaid Balance"
              value={formatCurrency(totalUnpaid)}
              icon={AlertCircle}
              description="Unpaid amount"
            />
            <KPICard
              title="Workforce Availability"
              value={`${availabilityRate.toFixed(0)}%`}
              icon={Users}
              description="Next 4 weeks average"
            />
          </div>

          <Tabs defaultValue="calendar" className="space-y-4">
            <TabsList>
              <TabsTrigger value="calendar">Payment Calendar</TabsTrigger>
              <TabsTrigger value="settlement">Settlement List</TabsTrigger>
              <TabsTrigger value="changelog">Change Log</TabsTrigger>
            </TabsList>

            <TabsContent value="calendar">
              <EnhancedPaymentCalendar filteredProjects={filteredProjects} />
            </TabsContent>

            <TabsContent value="settlement">
              <SettlementList filteredProjects={filteredProjects} />
            </TabsContent>

            <TabsContent value="changelog">
              <RecentAuditLog />
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="resource">
          <ResourceAllocationView projects={projects} people={people} settings={settings} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
