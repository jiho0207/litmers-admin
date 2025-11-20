declare module "react-calendar-heatmap" {
  import { Component } from "react"

  export interface CalendarHeatmapProps {
    values: Array<{ date: string | Date; count: number }>
    startDate?: string | Date
    endDate?: string | Date
    classForValue?: (value: { date: string | Date; count: number } | null) => string
    tooltipDataAttrs?: (value: { date: string | Date; count: number } | null) => Record<string, string>
    onClick?: (value: { date: string | Date; count: number } | null) => void
    showWeekdayLabels?: boolean
    weekdayLabels?: string[]
    monthLabels?: string[]
    horizontal?: boolean
    gutterSize?: number
    square?: boolean
    showOutOfRangeDays?: boolean
  }

  export default class CalendarHeatmap extends Component<CalendarHeatmapProps> {}
}

