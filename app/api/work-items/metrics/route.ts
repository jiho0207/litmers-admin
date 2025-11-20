import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { requireProjectManagementAccess } from "@/lib/auth/permissions"
import { fetchPeople, fetchTimeEntriesByWorkItem, updateWorkItem } from "@/lib/supabase/repositories"
import { getServiceSupabaseClient } from "@/lib/supabase/server"
import { getTotalWorkdays } from "@/lib/time-entry/workdays"

const metricsSchema = z.object({
  workItemId: z.string().uuid().optional(),
  workItemIds: z.array(z.string().uuid()).optional(),
})

const getHourlyRate = (annualSalary: number | undefined, workHoursPerDay: number): number => {
  if (!annualSalary || !workHoursPerDay) return 0
  return annualSalary / (12 * 4 * 5 * workHoursPerDay)
}

export async function POST(request: NextRequest) {
  console.log("[work-items/metrics] API 호출 시작")
  await requireProjectManagementAccess()

  const body = await request.json()
  console.log("[work-items/metrics] 요청 본문:", JSON.stringify(body, null, 2))
  const { workItemId, workItemIds } = metricsSchema.parse(body)

  console.log("[work-items/metrics] Settings 로드 중...")
  const client = await getServiceSupabaseClient()
  const { data: settingsRow } = await client
    .from("settings")
    .select("work_hours_per_day, work_days_by_month")
    .limit(1)
    .maybeSingle()

  const workHoursPerDay = settingsRow?.work_hours_per_day ?? 8
  const workDaysByMonth = (settingsRow?.work_days_by_month as Record<string, string[]>) ?? {}
  console.log("[work-items/metrics] Settings 로드 완료:", { workHoursPerDay, workDaysByMonthKeys: Object.keys(workDaysByMonth) })

  const settings = {
    workHoursPerDay,
    workDaysByMonth,
    projectTypes: [],
    devModes: [],
    tags: [],
  }

  console.log("[work-items/metrics] People 데이터 로드 중...")
  const people = await fetchPeople()
  const peopleMap = new Map(people.map((person) => [person.id, person]))
  console.log("[work-items/metrics] People 로드 완료:", people.length, "명")

  console.log("[work-items/metrics] Work items 로드 중...", { workItemId, workItemIds })
  const query = client.from("work_items").select("*")
  if (workItemId) query.eq("id", workItemId)
  if (workItemIds && workItemIds.length > 0) query.in("id", workItemIds)

  const { data: workItems, error } = await query
  if (error) {
    console.error("[work-items/metrics] Failed to load work items", error)
    return NextResponse.json({ error: "작업 항목을 불러오지 못했습니다." }, { status: 500 })
  }
  console.log("[work-items/metrics] Work items 로드 완료:", workItems?.length ?? 0, "개")

  console.log("[work-items/metrics] 메트릭 계산 시작...")
  const payloads: Array<{ id: string; estimatedHours: number; estimatedCost: number; actualHours: number; actualCost: number }> = []

  for (const row of workItems ?? []) {
    const workItemId = row.id
    const start = row.start_date ?? row.start
    const end = row.end_date ?? row.end
    if (!start || !end) {
      console.log(`[work-items/metrics] Work item ${workItemId} 건너뛰기: start 또는 end 날짜 없음`)
      continue
    }

    const startDate = typeof start === "string" ? start : start.toISOString().split("T")[0]
    const endDate = typeof end === "string" ? end : end.toISOString().split("T")[0]
    const totalWorkdays = getTotalWorkdays(startDate, endDate, settings)
    const estimatedWorkAmount = row.estimated_work_amount ?? row.workload_pct ?? 100
    const dailyHours = (workHoursPerDay * estimatedWorkAmount) / 100
    const estimatedHours = totalWorkdays * dailyHours

    const assigneeId = row.assignee_id
    const person = assigneeId ? peopleMap.get(assigneeId) : undefined
    const hourlyRate = getHourlyRate(person?.annualSalary, workHoursPerDay)

    const estimatedCost = estimatedHours * hourlyRate

    const entries = await fetchTimeEntriesByWorkItem(workItemId)
    const actualHours = entries.reduce((sum, entry) => sum + entry.actualHours, 0)
    const actualCost = actualHours * hourlyRate

    console.log(`[work-items/metrics] Work item ${workItemId} 계산 완료:`, {
      estimatedHours: estimatedHours.toFixed(2),
      estimatedCost: estimatedCost.toFixed(2),
      actualHours: actualHours.toFixed(2),
      actualCost: actualCost.toFixed(2),
      timeEntriesCount: entries.length,
    })

    payloads.push({ id: workItemId, estimatedHours, estimatedCost, actualHours, actualCost })
  }

  console.log("[work-items/metrics] DB 업데이트 시작...", payloads.length, "개 work item")
  const updates = []
  for (const payload of payloads) {
    console.log(`[work-items/metrics] Work item ${payload.id} 업데이트 중...`)
    const updated = await updateWorkItem(payload.id, {
      estimatedWorkHours: payload.estimatedHours,
      estimatedCost: payload.estimatedCost,
      actualHours: payload.actualHours,
      actualCost: payload.actualCost,
    })
    console.log(`[work-items/metrics] Work item ${payload.id} 업데이트 완료`)
    updates.push(updated)
  }

  console.log("[work-items/metrics] API 호출 완료:", { updated: updates.length, totalPayloads: payloads.length })
  return NextResponse.json({ updated: updates.length, payloads })
}

