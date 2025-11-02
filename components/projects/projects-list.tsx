"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import type { Project } from "@/lib/types"

interface ProjectsListProps {
  projects: Project[]
  contracts: Array<{ id: string; projectName: string; companyId: string }>
  companies: Array<{ id: string; name: string }>
  people: Array<{ id: string; name: string; role: string }>
  onRowClick: (project: Project) => void
}

const statusColors = {
  계획: "bg-blue-100 text-blue-800",
  진행: "bg-green-100 text-green-800",
  완료: "bg-gray-100 text-gray-800",
  보류: "bg-yellow-100 text-yellow-800",
}

export function ProjectsList({ projects, contracts, companies, people, onRowClick }: ProjectsListProps) {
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
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground">
                No projects found.
              </TableCell>
            </TableRow>
          ) : (
            projects.map((project) => {
              const contract = contracts.find((c) => c.id === project.contractId)
              const company = companies.find((c) => c.id === contract?.companyId)
              const pmWorkItems = project.workItems.filter((w) => w.role === "PM")
              const pmIds = [...new Set(pmWorkItems.map((w) => w.assigneeId))]
              const pms = pmIds.map((id) => people.find((p) => p.id === id)?.name).filter(Boolean)

              return (
                <TableRow
                  key={project.id}
                  className="cursor-pointer hover:bg-accent"
                  onClick={() => onRowClick(project)}
                >
                  <TableCell className="font-medium">{project.name}</TableCell>
                  <TableCell>{company?.name || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusColors[project.status]}>
                      {project.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{project.workItems.length} tasks</TableCell>
                  <TableCell>{pms.length > 0 ? pms.join(", ") : "-"}</TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
