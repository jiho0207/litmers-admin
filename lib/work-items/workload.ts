import type { WorkItem } from "@/lib/types"

const ACTIVE_STATUSES: WorkItem["status"][] = ["예정됨", "진행중", "지연됨"]

const toDateValue = (value: Date | string): Date => {
  if (value instanceof Date) return value
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return new Date()
  }
  return date
}

const overlaps = (rangeA: { start: Date; end: Date }, rangeB: { start: Date; end: Date }) => {
  return rangeA.start <= rangeB.end && rangeA.end >= rangeB.start
}

export interface WorkloadCheckInput {
  id?: string
  assigneeId: string
  start: Date
  end: Date
  workloadPct: number
  status?: WorkItem["status"]
}

export interface WorkloadConflictResult {
  conflicts: WorkItem[]
  totalPct: number
  projectedPct: number
  availablePct: number
  hasConflict: boolean
}

export function evaluateWorkloadConflict(
  workItems: WorkItem[],
  candidate: WorkloadCheckInput,
): WorkloadConflictResult {
  const candidateRange = { start: candidate.start, end: candidate.end }
  const conflicts = workItems.filter((item) => {
    if (!item) return false
    if (item.assigneeId !== candidate.assigneeId) return false
    if (candidate.id && item.id === candidate.id) return false
    if (item.status && !ACTIVE_STATUSES.includes(item.status)) return false
    const itemRange = { start: toDateValue(item.start), end: toDateValue(item.end) }
    return overlaps(candidateRange, itemRange)
  })

  const totalPct = conflicts.reduce((sum, item) => sum + (item.workloadPct ?? 0), 0)
  const projectedPct = totalPct + (candidate.workloadPct ?? 0)
  const availablePct = Math.max(0, 100 - totalPct)

  return {
    conflicts,
    totalPct,
    projectedPct,
    availablePct,
    hasConflict: projectedPct > 100,
  }
}
