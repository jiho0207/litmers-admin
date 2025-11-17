"use client"

import { useMemo, useState, useEffect } from "react"
import { dataStore } from "@/lib/store"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertCircle } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

function getKoreanDayOfWeek(date: Date): string {
  const days = ["일", "월", "화", "수", "목", "금", "토"]
  return days[date.getDay()]
}

function isWeekend(date: Date): boolean {
  const day = date.getDay()
  return day === 0 || day === 6 // Sunday or Saturday
}

export function ResourceAllocationView() {
  const [viewMode, setViewMode] = useState<"week" | "month">("month")
  const [projects, setProjects] = useState(dataStore.projects)
  const [people, setPeople] = useState(dataStore.people)
  const [settings, setSettings] = useState(dataStore.settings)
  const [selectedRole, setSelectedRole] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = dataStore.subscribe(() => {
      setProjects([...dataStore.projects])
      setPeople([...dataStore.people])
      setSettings({ ...dataStore.settings })
    })
    return unsubscribe
  }, [])

  const roles = useMemo(() => {
    const uniqueRoles = new Set(people.map((p) => p.role))
    return Array.from(uniqueRoles).sort()
  }, [people])

  const today = new Date()
  const startDate = new Date(today)
  startDate.setDate(today.getDate() - 7)

  const endDate = new Date(today)
  endDate.setDate(today.getDate() + (viewMode === "week" ? 14 : 60))

  const dateRange: Date[] = []
  const currentDate = new Date(startDate)

  while (currentDate <= endDate) {
    dateRange.push(new Date(currentDate))
    currentDate.setDate(currentDate.getDate() + 1)
  }

  const filteredPeople = selectedRole ? people.filter((p) => p.role === selectedRole) : people

  const getPersonWorkload = (personId: string, dateStr: string): number => {
    let totalWorkload = 0
    projects.forEach((project) => {
      const workItems = (project.workItems || []).filter((wi) => {
        const wiStart = new Date(wi.start)
        const wiEnd = new Date(wi.end)
        return (
          wi.assigneeId === personId &&
          dateStr >= wiStart.toISOString().split("T")[0] &&
          dateStr <= wiEnd.toISOString().split("T")[0]
        )
      })
      workItems.forEach((wi) => {
        totalWorkload += wi.workloadPct / 100
      })
    })
    return totalWorkload
  }

  const getPersonProjects = (personId: string, dateStr: string): Array<{ name: string; workload: number }> => {
    const projectDetails: Array<{ name: string; workload: number }> = []
    projects.forEach((project) => {
      const workItems = (project.workItems || []).filter((wi) => {
        const wiStart = new Date(wi.start)
        const wiEnd = new Date(wi.end)
        return (
          wi.assigneeId === personId &&
          dateStr >= wiStart.toISOString().split("T")[0] &&
          dateStr <= wiEnd.toISOString().split("T")[0]
        )
      })
      workItems.forEach((wi) => {
        projectDetails.push({
          name: project.name,
          workload: wi.workloadPct / 100,
        })
      })
    })
    return projectDetails
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center justify-between p-4">
          <div className="font-semibold">사람별 리소스 현황</div>
          <Select value={viewMode} onValueChange={(v) => setViewMode(v as "week" | "month")}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">주간 보기</SelectItem>
              <SelectItem value="month">월간 보기</SelectItem>
            </SelectContent>
          </Select>
          <Select value={selectedRole} onValueChange={setSelectedRole}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={null}>전체보기</SelectItem>
              {roles.map((role) => (
                <SelectItem key={role} value={role}>
                  {role}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Tabs value={selectedRole || "all"} onValueChange={setSelectedRole}>
        <TabsList className="mb-4">
          <TabsTrigger value="all">전체보기</TabsTrigger>
          {roles.map((role) => (
            <TabsTrigger key={role} value={role}>
              {role}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedRole || "all"} className="mt-4">
          <Card className="p-4">
            <div className="overflow-x-auto">
              <TooltipProvider>
                <table className="w-full border-collapse text-xs">
                  <thead className="sticky top-0 bg-background z-10">
                    <tr className="border-b">
                      <th className="p-2 text-left font-medium border-r bg-muted w-[100px] sticky left-0 z-20">날짜</th>
                      <th className="p-2 text-center font-medium border-r bg-muted w-[50px]">
                        남는
                        <br />
                        리소스
                      </th>
                      <th className="p-2 text-center font-medium border-r bg-muted w-[50px]">
                        예정된
                        <br />
                        리소스
                      </th>
                      {filteredPeople.map((person) => (
                        <th key={person.id} className="p-2 text-center font-medium border-r bg-muted w-[50px]">
                          <div className="truncate" title={person.name}>
                            {person.name}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {dateRange.map((date) => {
                      const dateStr = date.toISOString().split("T")[0]
                      const isToday = dateStr === today.toISOString().split("T")[0]
                      const dayOfWeek = getKoreanDayOfWeek(date)
                      const isWeekendDay = isWeekend(date)

                      const totalScheduled = filteredPeople.reduce((sum, person) => {
                        const workload = getPersonWorkload(person.id, dateStr)
                        return sum + workload
                      }, 0)

                      const totalCapacity = filteredPeople.length * 1.0
                      const remaining = totalCapacity - totalScheduled
                      const isOverallocatedDay = remaining < 0

                      return (
                        <tr
                          key={dateStr}
                          className={`border-b hover:bg-muted/50 ${
                            isToday ? "bg-blue-50 border-l-4 border-l-blue-500" : ""
                          } ${
                            isWeekendDay
                              ? "bg-gray-100 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(0,0,0,0.03)_10px,rgba(0,0,0,0.03)_20px)]"
                              : ""
                          } ${
                            isOverallocatedDay ? "bg-red-50/60" : ""
                          }`}
                        >
                          <td className="p-2 border-r font-medium w-[100px] sticky left-0 bg-background">
                            <div className="flex items-center gap-1">
                              <span>
                                {date.getMonth() + 1}/{date.getDate()}
                              </span>
                              <span
                                className={`text-[10px] ${
                                  dayOfWeek === "토"
                                    ? "text-blue-600"
                                    : dayOfWeek === "일"
                                      ? "text-red-600"
                                      : "text-muted-foreground"
                                }`}
                              >
                                ({dayOfWeek})
                              </span>
                            </div>
                          </td>
                          <td className="p-2 text-center border-r w-[50px]">
                            <div className="flex items-center justify-center gap-1">
                              {isOverallocatedDay && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <AlertCircle className="h-3.5 w-3.5 text-red-600" />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>이 날짜에 리소스가 {Math.abs(remaining).toFixed(1)} 만큼 초과 배정되었습니다.</p>
                                  </TooltipContent>
                                </Tooltip>
                              )}
                              <span
                                className={
                                  remaining < 0
                                    ? "text-red-600 font-semibold"
                                    : remaining < 0.5
                                      ? "text-orange-600"
                                      : "text-green-600"
                                }
                              >
                                {remaining.toFixed(1)}
                              </span>
                            </div>
                          </td>
                          <td className="p-2 text-center border-r w-[50px]">{totalScheduled.toFixed(1)}</td>
                          {filteredPeople.map((person) => {
                            const workload = getPersonWorkload(person.id, dateStr)
                            const projects = getPersonProjects(person.id, dateStr)

                            return (
                              <td key={person.id} className="p-2 border-r w-[50px]">
                                {workload > 0 ? (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div
                                        className={`text-center py-1 rounded cursor-pointer relative ${
                                          workload === 0
                                            ? "bg-gray-100 text-gray-400"
                                            : workload <= 0.4
                                              ? "bg-yellow-100 text-yellow-800"
                                              : workload <= 1.0
                                                ? "bg-orange-100 text-orange-800"
                                                : "bg-green-100 text-green-800"
                                        }`}
                                      >
                                        {workload > 1.0 && (
                                          <AlertCircle className="absolute -top-1 -right-1 h-3 w-3 text-red-600" />
                                        )}
                                        {workload.toFixed(1)}
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent side="top" className="max-w-xs">
                                      <div className="space-y-1">
                                        <div className="font-semibold">
                                          {person.name} - {workload.toFixed(1)}
                                        </div>
                                        {projects.map((proj, idx) => (
                                          <div key={idx} className="text-xs">
                                            • {proj.name}: {proj.workload.toFixed(1)}
                                          </div>
                                        ))}
                                      </div>
                                    </TooltipContent>
                                  </Tooltip>
                                ) : (
                                  <div className="text-center text-gray-400">-</div>
                                )}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </TooltipProvider>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
