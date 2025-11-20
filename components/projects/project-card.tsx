"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Project, Person } from "@/lib/types"

export interface ProjectCardProps {
  project: Project
  assignedPeople: Person[]
  roleDistribution: string
  totalWorkHours: number
  avgWorkload: number
  peopleCount: number
  profitability: number
  salesOwner?: Person
  pmOwner?: Person | null
  onClick?: (project: Project) => void
  showCompanyId?: boolean
  // Financial data
  totalContractPrice?: number
  expectedProfitability?: number
  realProfitability?: number
}

// Helper functions for profitability styling
export function getProfitabilityColor(profitability: number): string {
  if (profitability >= 70) return "text-emerald-600 font-semibold"
  if (profitability >= 50) return "text-emerald-500 font-semibold"
  if (profitability >= 30) return "text-amber-500 font-semibold"
  if (profitability >= 10) return "text-orange-500 font-semibold"
  return "text-red-500 font-semibold"
}

export function getProfitabilityBgColor(profitability: number): string {
  if (profitability >= 70) return "bg-emerald-50 border-emerald-200"
  if (profitability >= 50) return "bg-emerald-50/50 border-emerald-200/50"
  if (profitability >= 30) return "bg-amber-50 border-amber-200"
  if (profitability >= 10) return "bg-orange-50 border-orange-200"
  return "bg-red-50 border-red-200"
}

export function availabilityColor(value: number): string {
  if (value >= 70) return "text-emerald-600"
  if (value >= 50) return "text-emerald-500"
  if (value >= 30) return "text-amber-500"
  if (value >= 10) return "text-orange-500"
  return "text-red-500"
}

export function ProjectCard({
  project,
  assignedPeople,
  roleDistribution,
  totalWorkHours,
  avgWorkload,
  peopleCount,
  profitability,
  salesOwner,
  pmOwner,
  onClick,
  showCompanyId = false,
  totalContractPrice = 0,
  expectedProfitability = 0,
  realProfitability = 0,
}: ProjectCardProps) {
  return (
    <Card
      className={`p-4 border-2 ${getProfitabilityBgColor(profitability)} ${onClick ? "cursor-pointer hover:shadow-md transition-shadow" : ""}`}
      onClick={onClick ? () => onClick(project) : undefined}
    >
      <div className="space-y-3">
        {/* Financial Summary Section */}
        <div className="space-y-2 pb-3 border-b">
          <div className="flex items-center gap-2">
            <span className="text-lg">📌</span>
            <h3 className="text-sm font-semibold">Financial Summary</h3>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {/* Total Contract Price */}
            <div className="bg-blue-50 border border-blue-200 rounded-md p-2">
              <div className="text-xs text-muted-foreground mb-1">Total Contract Price</div>
              <div className="text-sm font-bold text-blue-700">₩{totalContractPrice.toLocaleString()}</div>
            </div>
            {/* Expected Profitability */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-md p-2">
              <div className="text-xs text-muted-foreground mb-1">Expected Profitability</div>
              <div className="text-sm font-bold text-emerald-700">{(expectedProfitability * 100).toFixed(1)}%</div>
            </div>
            {/* Real Profitability */}
            <div className="bg-purple-50 border border-purple-200 rounded-md p-2">
              <div className="text-xs text-muted-foreground mb-1">Real Profitability</div>
              <div className="text-sm font-bold text-purple-700">{(realProfitability * 100).toFixed(1)}%</div>
            </div>
          </div>
        </div>

        <div className="flex items-start justify-between">
          <div>
            <div className="font-semibold text-base">{project.name}</div>
            {showCompanyId && project.companyId && (
              <div className="text-sm text-muted-foreground">Company ID: {project.companyId}</div>
            )}
            <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
              {salesOwner && (
                <div>
                  <span className="font-medium">Sales: </span>
                  <span>{salesOwner.name}</span>
                </div>
              )}
              {pmOwner && (
                <div>
                  <span className="font-medium">PM: </span>
                  <span>{pmOwner.name}</span>
                </div>
              )}
            </div>
          </div>
          <Badge variant={project.status === "진행" ? "default" : "outline"}>{project.status}</Badge>
        </div>
        <div className="space-y-2 text-sm">
          <div className={`p-2 rounded-md border ${getProfitabilityBgColor(profitability)}`}>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Expected Profitability: </span>
              <span className={getProfitabilityColor(profitability)}>{profitability.toFixed(1)}%</span>
            </div>
          </div>
          <div>
            <span className="text-muted-foreground">Assigned: </span>
            <span className="font-semibold">{peopleCount} people</span>
          </div>
          <div>
            <span className="text-muted-foreground">Roles: </span>
            <span>{roleDistribution || "None"}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Work Hours: </span>
            <span>{totalWorkHours.toFixed(1)}h</span>
          </div>
          <div>
            <span className="text-muted-foreground">Avg Workload: </span>
            <span className={availabilityColor(100 - avgWorkload)}>{avgWorkload.toFixed(1)}%</span>
          </div>
        </div>
        {assignedPeople.length > 0 && (
          <div className="flex items-center gap-2 pt-2 border-t">
            <div className="flex -space-x-2">
              {assignedPeople.slice(0, 5).map((person) => (
                <div
                  key={person.id}
                  className="w-8 h-8 rounded-full bg-primary/10 border-2 border-background flex items-center justify-center text-xs font-semibold"
                  title={person.name}
                >
                  {person.name.charAt(0)}
                </div>
              ))}
            </div>
            {assignedPeople.length > 5 && (
              <span className="text-xs text-muted-foreground">+{assignedPeople.length - 5}</span>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}

