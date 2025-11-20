import type { TimeEntry, WorkItem, Person, Settings } from "@/lib/types"
import { isWorkday, getTotalWorkdays } from "./workdays"

/**
 * Calculate actual duration (sum of actual_hours) for a work item
 * Only includes entries where date <= today
 * @param workItemId - Work item ID
 * @param timeEntries - Array of all time entries
 * @returns Total actual hours (duration)
 */
export function calculateActualDuration(
  workItemId: string,
  timeEntries: TimeEntry[],
): number {
  const today = new Date().toISOString().split("T")[0] // YYYY-MM-DD

  return timeEntries
    .filter((entry) => entry.workItemId === workItemId && entry.date <= today)
    .reduce((sum, entry) => sum + entry.actualHours, 0)
}

/**
 * Calculate actual cost for a work item
 * Includes overtime cost (1.5x) for non-workday entries
 * @param workItemId - Work item ID
 * @param timeEntries - Array of all time entries
 * @param assignee - Person assigned to the work item
 * @param settings - Settings object with workDaysByMonth and workHoursPerDay
 * @returns Total actual cost
 */
export function calculateActualCost(
  workItemId: string,
  timeEntries: TimeEntry[],
  assignee: Person,
  settings: Settings,
): number {
  const today = new Date().toISOString().split("T")[0] // YYYY-MM-DD
  const relevantEntries = timeEntries.filter(
    (entry) => entry.workItemId === workItemId && entry.date <= today,
  )

  if (relevantEntries.length === 0 || !assignee.annualSalary) {
    return 0
  }

  // Calculate hourly rate: annualSalary / (12 months * 4 weeks * 5 days * workHoursPerDay)
  const hourlyRate = assignee.annualSalary / (12 * 4 * 5 * settings.workHoursPerDay)

  let totalCost = 0

  for (const entry of relevantEntries) {
    const isWorkdayDate = isWorkday(entry.date, settings)
    const baseCost = entry.actualHours * hourlyRate

    if (isWorkdayDate) {
      totalCost += baseCost
    } else {
      // Non-workday: overtime cost (1.5x)
      totalCost += baseCost * 1.5
    }
  }

  return totalCost
}

/**
 * Calculate overtime cost for a specific time entry
 * @param entry - Time entry
 * @param assignee - Person assigned
 * @param settings - Settings object
 * @returns Overtime cost (0 if workday or actualHours is 0)
 */
export function calculateOvertimeCost(
  entry: TimeEntry,
  assignee: Person,
  settings: Settings,
): number {
  if (!isWorkday(entry.date, settings) && entry.actualHours > 0) {
    if (!assignee.annualSalary) {
      return 0
    }
    const hourlyRate = assignee.annualSalary / (12 * 4 * 5 * settings.workHoursPerDay)
    return entry.actualHours * hourlyRate * 0.5 // Only the overtime portion (0.5x extra)
  }
  return 0
}

/**
 * Get total assigned hours for a work item
 * This is typically calculated from workloadPct and workHoursPerDay
 * @param workItem - Work item
 * @param settings - Settings object
 * @returns Total assigned hours
 */
export function getTotalAssignedHours(workItem: WorkItem, settings: Settings): number {
  if (!workItem.start || !workItem.end) {
    return 0
  }

  const startDate = typeof workItem.start === "string" ? workItem.start : workItem.start.toISOString().split("T")[0]
  const endDate = typeof workItem.end === "string" ? workItem.end : workItem.end.toISOString().split("T")[0]

  const totalWorkdays = getTotalWorkdays(startDate, endDate, settings)
  const dailyHours = (settings.workHoursPerDay * workItem.workloadPct) / 100

  return totalWorkdays * dailyHours
}

