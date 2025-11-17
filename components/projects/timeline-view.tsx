"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Project } from "@/lib/types"
import { formatDate } from "@/lib/utils/format"
import {
  ResponsiveContainer,
  ComposedChart,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  Bar,
  CartesianGrid,
  Cell,
} from "recharts"

interface TimelineViewProps {
  projects: Project[]
  people: Array<{ id: string; name: string; role: string }>
}

type TimelineDatum = {
  id: string
  label: string
  projectName: string
  assigneeName: string
  role: string
  start: number
  end: number
  startOffset: number
  duration: number
  color: string
}

export function TimelineView({ projects, people }: TimelineViewProps) {
  const { data, domain, minTimestamp } = useMemo(() => {
    const palette = ["#6366F1", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6"]
    const items: TimelineDatum[] = []

    projects.forEach((project, projectIndex) => {
      const color = palette[projectIndex % palette.length]
      project.workItems.forEach((item) => {
        const assignee = people.find((person) => person.id === item.assigneeId)
        const start = new Date(item.start).getTime()
        const end = new Date(item.end).getTime()
        const duration = Math.max(end - start, 24 * 60 * 60 * 1000) // 최소 1일 표시
        items.push({
          id: item.id,
          label: `${assignee ? assignee.name : "미배정"} · ${project.name}`,
          projectName: project.name,
          assigneeName: assignee ? assignee.name : "미배정",
          role: item.role,
          start,
          end,
          startOffset: start,
          duration,
          color,
        })
      })
    })

    if (items.length === 0) {
      return { data: [], domain: 0, minTimestamp: Date.now() }
    }

    const minTimestamp = Math.min(...items.map((item) => item.start))
    const maxTimestamp = Math.max(...items.map((item) => item.end))
    const domain = Math.max(maxTimestamp - minTimestamp, 24 * 60 * 60 * 1000)

    const normalized = items
      .map((item) => ({
        ...item,
        startOffset: item.start - minTimestamp,
      }))
      .sort((a, b) => a.start - b.start)

    return { data: normalized, domain, minTimestamp }
  }, [projects, people])

  if (data.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">작업 항목이 없습니다.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">프로젝트 타임라인</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="w-full h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              layout="vertical"
              margin={{ top: 16, right: 16, bottom: 16, left: 16 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                type="number"
                tickFormatter={(value) => formatDate(new Date(minTimestamp + value))}
                domain={[0, domain]}
              />
              <YAxis type="category" dataKey="label" width={200} />
              <RechartsTooltip
                cursor={{ fill: "rgba(99,102,241,0.1)" }}
                formatter={(_, __, payload) => {
                  const item = payload?.payload as TimelineDatum
                  return [
                    `${formatDate(new Date(item.start))} ~ ${formatDate(new Date(item.end))}`,
                    `${item.assigneeName} (${item.role})`,
                  ]
                }}
              />
              <Bar dataKey="startOffset" stackId="timeline" fill="transparent" isAnimationActive={false} />
              <Bar
                dataKey="duration"
                stackId="timeline"
                isAnimationActive={false}
                radius={[0, 4, 4, 0]}
                minPointSize={6}
              >
                {data.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
