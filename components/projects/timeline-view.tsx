"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import type { Project, WorkItem } from "@/lib/types"
import { formatDate } from "@/lib/utils/format"

interface TimelineViewProps {
  projects: Project[]
  people: Array<{ id: string; name: string; role: string }>
}

export function TimelineView({ projects, people }: TimelineViewProps) {
  const timelineData = useMemo(() => {
    const allWorkItems: Array<WorkItem & { projectName: string; personName: string }> = []

    projects.forEach((project) => {
      project.workItems.forEach((workItem) => {
        const person = people.find((p) => p.id === workItem.assigneeId)
        if (person) {
          allWorkItems.push({
            ...workItem,
            projectName: project.name,
            personName: person.name,
          })
        }
      })
    })

    // Sort by start date
    allWorkItems.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())

    // Group by person
    const grouped = allWorkItems.reduce(
      (acc, item) => {
        if (!acc[item.assigneeId]) {
          acc[item.assigneeId] = {
            personName: item.personName,
            workItems: [],
          }
        }
        acc[item.assigneeId].workItems.push(item)
        return acc
      },
      {} as Record<string, { personName: string; workItems: typeof allWorkItems }>,
    )

    return grouped
  }, [projects, people])

  return (
    <div className="space-y-4">
      {Object.entries(timelineData).length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">작업 항목이 없습니다.</p>
          </CardContent>
        </Card>
      ) : (
        Object.entries(timelineData).map(([personId, data]) => (
          <Card key={personId}>
            <CardHeader>
              <CardTitle className="text-base">{data.personName}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.workItems.map((item) => (
                <div key={item.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.projectName}</p>
                    </div>
                    <Badge variant="outline" className="ml-2">
                      {item.role}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>
                      {formatDate(item.start)} ~ {formatDate(item.end)}
                    </span>
                    <span>·</span>
                    <span>{item.workloadPct}% 배정</span>
                  </div>
                  <Progress value={item.workloadPct} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
