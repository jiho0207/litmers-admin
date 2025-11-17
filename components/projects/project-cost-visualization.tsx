"use client"

import { Card } from "@/components/ui/card"
import { formatCurrency } from "@/lib/utils/format"
import type { Project, Contract, Settings, Person } from "@/lib/types"

interface ProjectCostVisualizationProps {
  project: Project
  contract: Contract
  settings: Settings
  people: Person[]
}

export function ProjectCostVisualization({ project, contract, settings, people }: ProjectCostVisualizationProps) {
  const getHourlyRate = (personId: string): number => {
    const person = people.find((p) => p.id === personId)
    if (!person || !person.annualSalary) return 0
    // Assuming 250 work days per year
    const workDaysPerYear = 250
    return person.annualSalary / (workDaysPerYear * settings.workHoursPerDay)
  }

  // Calculate total contract amount
  const totalContractAmount = contract.milestones?.reduce((sum, m) => sum + m.amount, 0) || 0

  // Calculate maximum cost (50% of contract amount)
  const maxCost = totalContractAmount * 0.5

  const expectedTotalCost = (project.workItems || []).reduce((sum, wi) => {
    const workDays = Math.ceil((new Date(wi.end).getTime() - new Date(wi.start).getTime()) / (1000 * 60 * 60 * 24))
    const dailyHours = (settings.workHoursPerDay * wi.workloadPct) / 100
    const totalHours = workDays * dailyHours
    const hourlyRate = getHourlyRate(wi.assigneeId)
    const cost = totalHours * hourlyRate
    return sum + cost
  }, 0)

  const actualCost = (project.workItems || []).reduce((sum, wi) => {
    const actualHours = (wi.actuals || []).reduce((h, a) => h + a.hours, 0)
    const hourlyRate = getHourlyRate(wi.assigneeId)
    const cost = actualHours * hourlyRate
    return sum + cost
  }, 0)

  // Calculate percentages for the progress bar
  const actualPercentage = maxCost > 0 ? (actualCost / maxCost) * 100 : 0
  const expectedPercentage = maxCost > 0 ? (expectedTotalCost / maxCost) * 100 : 0

  return (
    <Card className="p-6 space-y-4 gap-0">
      <div className="flex items-center justify-between border-b pb-3">
        <h3 className="text-lg font-semibold">총 계약금액</h3>
        <p className="text-2xl font-bold">₩{totalContractAmount.toLocaleString()}</p>
      </div>

      <div className="space-y-3">
        {/* Progress bar wrapper with padding for marker */}
        <div className="relative pt-16">
          {/* Expected marker positioned at (expectedTotalCost / maxCost) * 100% */}
          <div
            className="absolute top-0 flex flex-col items-center"
            style={{ left: `${Math.min(expectedPercentage, 100)}%`, transform: "translateX(-50%)" }}
          >
            <div className="text-center">
              <div className="text-lg font-semibold mb-1">예상</div>
              <div className="text-2xl">↓</div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="relative h-16 bg-muted rounded-lg overflow-hidden flex items-center">
            {/* Actual cost bar (purple) */}
            <div
              className="h-full bg-purple-500 flex items-center justify-center text-white font-bold text-xl transition-all"
              style={{ width: `${Math.min(actualPercentage, 100)}%` }}
            >
              {actualPercentage > 10 && formatCurrency(actualCost)}
            </div>
          </div>
        </div>

        {/* Labels below the bar */}
        <div className="flex items-center justify-between text-lg">
          <div>
            <span className="font-medium">예상 총 비용 </span>
            <span className="font-bold">{formatCurrency(expectedTotalCost)}</span>
          </div>
          <div>
            <span className="font-medium">최대 비용 </span>
            <span className="font-bold">{formatCurrency(maxCost)}</span>
          </div>
        </div>
      </div>
    </Card>
  )
}
