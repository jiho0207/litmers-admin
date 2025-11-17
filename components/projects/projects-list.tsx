"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Pencil, Trash2 } from "lucide-react"
import type { Project } from "@/lib/types"

interface ProjectsListProps {
  projects: Project[]
  contracts: Array<{ id: string; projectName: string; companyId: string }>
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

export function ProjectsList({ projects, contracts, companies, people, onRowClick, onEdit, onDelete }: ProjectsListProps) {
  return (
    <div className="rounded-lg border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Project Name</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Task Count</TableHead>
            <TableHead>PM</TableHead>
            {(onEdit || onDelete) && <TableHead className="text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.length === 0 ? (
            <TableRow>
              <TableCell colSpan={onEdit || onDelete ? 6 : 5} className="text-center text-muted-foreground">
                No projects found.
              </TableCell>
            </TableRow>
          ) : (
            projects.map((project) => {
              const contract = contracts.find((c) => project.contractIds.includes(c.id)) // Changed: contractIds is now an array
              const company = companies.find((c) => c.id === contract?.companyId)
              const pmWorkItems = project.workItems.filter((w) => w.role === "PM")
              const pmIds = [...new Set(pmWorkItems.map((w) => w.assigneeId))]
              const pms = pmIds.map((id) => people.find((p) => p.id === id)?.name).filter(Boolean)

              return (
                <TableRow
                  key={project.id}
                  className="hover:bg-accent"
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
                    className="cursor-pointer"
                    onClick={() => onRowClick(project)}
                  >
                    {project.workItems.length} tasks
                  </TableCell>
                  <TableCell 
                    className="cursor-pointer"
                    onClick={() => onRowClick(project)}
                  >
                    {pms.length > 0 ? pms.join(", ") : "-"}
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
