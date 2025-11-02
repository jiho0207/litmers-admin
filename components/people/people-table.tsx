"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import type { Person } from "@/lib/types"
import { formatCurrency } from "@/lib/utils/format"

interface PeopleTableProps {
  people: Person[]
  projects: Array<{ id: string; workItems: Array<{ assigneeId: string; workloadPct: number; start: Date; end: Date }> }>
  onRowClick: (person: Person) => void
}

const roleColors = {
  PM: "bg-purple-100 text-purple-800",
  Designer: "bg-pink-100 text-pink-800",
  Dev: "bg-blue-100 text-blue-800",
  "No-code": "bg-green-100 text-green-800",
  QA: "bg-yellow-100 text-yellow-800",
  Sales: "bg-orange-100 text-orange-800",
}

export function PeopleTable({ people, projects, onRowClick }: PeopleTableProps) {
  const calculateAvgWorkload = (personId: string) => {
    const today = new Date()
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0)

    const workItems = projects.flatMap((p) =>
      p.workItems.filter((w) => {
        if (w.assigneeId !== personId) return false
        const start = new Date(w.start)
        const end = new Date(w.end)
        return start <= monthEnd && end >= monthStart
      }),
    )

    if (workItems.length === 0) return 0
    const totalPct = workItems.reduce((sum, w) => sum + w.workloadPct, 0)
    return Math.round(totalPct / workItems.length)
  }

  return (
    <div className="rounded-lg border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>이름</TableHead>
            <TableHead>역할</TableHead>
            <TableHead>계약형태</TableHead>
            <TableHead className="text-right">연봉</TableHead>
            <TableHead>주요 스택</TableHead>
            <TableHead className="text-right">현재 월 평균 배정률</TableHead>
            <TableHead>활성</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {people.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center text-muted-foreground">
                인력이 없습니다.
              </TableCell>
            </TableRow>
          ) : (
            people.map((person) => {
              const avgWorkload = calculateAvgWorkload(person.id)

              return (
                <TableRow key={person.id} className="cursor-pointer hover:bg-accent" onClick={() => onRowClick(person)}>
                  <TableCell className="font-medium">{person.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={roleColors[person.role]}>
                      {person.role}
                    </Badge>
                  </TableCell>
                  <TableCell>{person.contractType}</TableCell>
                  <TableCell className="text-right">
                    {person.annualSalary ? formatCurrency(person.annualSalary) : "-"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {person.skillStacks.slice(0, 3).map((stack) => (
                        <Badge key={stack} variant="secondary" className="text-xs">
                          {stack}
                        </Badge>
                      ))}
                      {person.skillStacks.length > 3 && (
                        <Badge variant="secondary" className="text-xs">
                          +{person.skillStacks.length - 3}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={avgWorkload > 80 ? "font-medium text-red-600" : ""}>{avgWorkload}%</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={person.active ? "bg-green-100 text-green-800" : ""}>
                      {person.active ? "활성" : "비활성"}
                    </Badge>
                  </TableCell>
                </TableRow>
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
