"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2 } from "lucide-react"
import type { Project } from "@/lib/types"
import { useMemo } from "react"

interface ProjectsListProps {
  projects: Project[]
  contracts: Array<{ id: string; projectName: string; companyId: string; amount: number }>
  companies: Array<{ id: string; name: string }>
  people: Array<{ id: string; name: string; role: string }>
  onRowClick: (project: Project) => void
  onEdit?: (project: Project) => void
  onDelete?: (project: Project) => void
}

const statusColors = {
  계획: "bg-blue-100 text-blue-800",
  진행: "bg-green-100 text-green-800",
  완료: "bg-gray-100 text-gray-800",
  보류: "bg-yellow-100 text-yellow-800",
}

// Calculate profitability color
const getProfitabilityColor = (profitability: number) => {
  if (profitability >= 70) return "text-emerald-600 font-semibold"
  if (profitability >= 50) return "text-emerald-500 font-semibold"
  if (profitability >= 30) return "text-amber-500 font-semibold"
  if (profitability >= 10) return "text-orange-500 font-semibold"
  return "text-red-500 font-semibold"
}

const getProfitabilityBgColor = (profitability: number) => {
  if (profitability >= 70) return "bg-emerald-50"
  if (profitability >= 50) return "bg-emerald-50/50"
  if (profitability >= 30) return "bg-amber-50"
  if (profitability >= 10) return "bg-orange-50"
  return "bg-red-50"
}

export function ProjectsList({ projects, contracts, companies, people, onRowClick, onEdit, onDelete }: ProjectsListProps) {
  const projectsWithProfitability = useMemo(() => {
    return projects.map((project) => {
      const totalEstimatedCost = (project.workItems || []).reduce((sum, wi) => sum + (wi.estimatedCost || 0), 0)
      // Sum up amounts from all contracts associated with this project
      const projectContracts = contracts.filter((c) => project.contractIds.includes(c.id))
      const totalContractAmount = projectContracts.reduce((sum, contract) => sum + (contract.amount || 0), 0)
      const profitability = totalContractAmount > 0 ? 100 * (1 - totalEstimatedCost / totalContractAmount) : 0
      return { project, profitability }
    })
  }, [projects, contracts])

  return (
    <div className="rounded-lg border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Project Name</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Profitability</TableHead>
            <TableHead>Task Count</TableHead>
            <TableHead>PM</TableHead>
            {(onEdit || onDelete) && <TableHead className="text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {projectsWithProfitability.length === 0 ? (
            <TableRow>
              <TableCell colSpan={onEdit || onDelete ? 7 : 6} className="text-center text-muted-foreground">
                No projects found.
              </TableCell>
            </TableRow>
          ) : (
            projectsWithProfitability.map(({ project, profitability }) => {
              // Use project.companyId directly (already set from primary contract)
              const company = companies.find((c) => c.id === project.companyId)
              // Use project.pmOwnerId directly instead of filtering workItems
              const pm = project.pmOwnerId ? people.find((p) => p.id === project.pmOwnerId) : null

              return (
                <TableRow
                  key={project.id}
                  className={`hover:bg-accent ${getProfitabilityBgColor(profitability)}`}
                >
                  <TableCell 
                    className="font-medium cursor-pointer"
                    onClick={() => onRowClick(project)}
                  >
                    {project.name}
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => onRowClick(project)}
                  >
                    {company?.name || "-"}
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => onRowClick(project)}
                  >
                    <Badge variant="outline" className={statusColors[project.status]}>
                      {project.status}
                    </Badge>
                  </TableCell>
                  <TableCell 
                    className={`cursor-pointer ${getProfitabilityColor(profitability)}`}
                    onClick={() => onRowClick(project)}
                  >
                    {profitability.toFixed(1)}%
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => onRowClick(project)}
                  >
                    {project.workItems.length} tasks
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => onRowClick(project)}
                  >
                    {pm?.name || "-"}
                  </TableCell>
                  {(onEdit || onDelete) && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {onEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation()
                              onEdit(project)
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                        {onDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation()
                              onDelete(project)
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
