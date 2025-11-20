import type { Settings } from "@/lib/types"

/**
 * Check if a date is a workday based on settings.workDaysByMonth
 * @param date - Date string in YYYY-MM-DD format
 * @param settings - Settings object with workDaysByMonth
 * @returns true if the date is a workday
 */
export function isWorkday(date: string, settings: Settings): boolean {
  const monthKey = date.substring(0, 7) // Extract YYYY-MM
  const workDaysForMonth = settings.workDaysByMonth[monthKey] ?? []
  return workDaysForMonth.includes(date)
}

/**
 * Get all workdays between start and end date (inclusive)
 * @param startDate - Start date string in YYYY-MM-DD format
 * @param endDate - End date string in YYYY-MM-DD format
 * @param settings - Settings object with workDaysByMonth
 * @returns Array of workday date strings
 */
export function getWorkdaysInRange(
  startDate: string,
  endDate: string,
  settings: Settings,
): string[] {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const workdays: string[] = []

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = formatDateString(d)
    if (isWorkday(dateStr, settings)) {
      workdays.push(dateStr)
    }
  }

  return workdays
}

/**
 * Get total number of workdays in a date range
 * @param startDate - Start date string in YYYY-MM-DD format
 * @param endDate - End date string in YYYY-MM-DD format
 * @param settings - Settings object with workDaysByMonth
 * @returns Total number of workdays
 */
export function getTotalWorkdays(
  startDate: string,
  endDate: string,
  settings: Settings,
): number {
  return getWorkdaysInRange(startDate, endDate, settings).length
}

/**
 * Calculate expected hours for a specific date based on work item assignment
 * @param date - Date string in YYYY-MM-DD format
 * @param totalAssignedHours - Total hours assigned to the work item
 * @param startDate - Work item start date (Date object or YYYY-MM-DD string)
 * @param endDate - Work item end date (Date object or YYYY-MM-DD string)
 * @param settings - Settings object with workDaysByMonth
 * @returns Expected hours for the date (0 if not a workday)
 */
export function calculateExpectedHours(
  date: string,
  totalAssignedHours: number,
  startDate: Date | string,
  endDate: Date | string,
  settings: Settings,
): number {
  if (!isWorkday(date, settings)) {
    return 0
  }

  const startDateStr = typeof startDate === "string" ? startDate : formatDateString(startDate)
  const endDateStr = typeof endDate === "string" ? endDate : formatDateString(endDate)

  const totalWorkdays = getTotalWorkdays(startDateStr, endDateStr, settings)
  if (totalWorkdays === 0) {
    return 0
  }

  return totalAssignedHours / totalWorkdays
}

/**
 * Format a Date object to YYYY-MM-DD string
 */
function formatDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

