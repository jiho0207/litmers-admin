"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, Upload, FileSpreadsheet, FileText } from "lucide-react"
import { formatCurrency } from "@/lib/utils/format"
import { format } from "date-fns"
import type { Project } from "@/lib/types"
import * as XLSX from "xlsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface SettlementListProps {
  filteredProjects: Project[]
}

export function SettlementList({ filteredProjects }: SettlementListProps) {
  const exportToXLSX = () => {
    const data = filteredProjects.map((project) => {
      const milestones = project.milestones || []
      const downPayment = milestones.find((m) => m.kind === "선금")
      const midPayment = milestones.find((m) => m.kind === "중도금")
      const finalPayment = milestones.find((m) => m.kind === "잔금")

      return {
        Project: project.name,
        "Down Payment Amount": downPayment?.amount ?? 0,
        "Down Payment Expected Date": downPayment?.dueDate ? format(new Date(downPayment.dueDate), "yyyy-MM-dd") : "",
        "Down Payment Paid Date": downPayment?.paidDate ? format(new Date(downPayment.paidDate), "yyyy-MM-dd") : "",
        "Interim Payment Amount": midPayment?.amount ?? 0,
        "Interim Payment Expected Date": midPayment?.dueDate ? format(new Date(midPayment.dueDate), "yyyy-MM-dd") : "",
        "Interim Payment Paid Date": midPayment?.paidDate ? format(new Date(midPayment.paidDate), "yyyy-MM-dd") : "",
        "Final Payment Amount": finalPayment?.amount ?? 0,
        "Final Payment Expected Date": finalPayment?.dueDate ? format(new Date(finalPayment.dueDate), "yyyy-MM-dd") : "",
        "Final Payment Paid Date": finalPayment?.paidDate ? format(new Date(finalPayment.paidDate), "yyyy-MM-dd") : "",
      }
    })

    const worksheet = XLSX.utils.json_to_sheet(data)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Settlement List")

    // Auto-size columns
    const maxWidth = 20
    const wscols = [
      { wch: 30 }, // Project
      { wch: maxWidth }, // Down Payment Amount
      { wch: maxWidth }, // Down Payment Expected Date
      { wch: maxWidth }, // Down Payment Paid Date
      { wch: maxWidth }, // Interim Payment Amount
      { wch: maxWidth }, // Interim Payment Expected Date
      { wch: maxWidth }, // Interim Payment Paid Date
      { wch: maxWidth }, // Final Payment Amount
      { wch: maxWidth }, // Final Payment Expected Date
      { wch: maxWidth }, // Final Payment Paid Date
    ]
    worksheet["!cols"] = wscols

    const fileName = `settlement-list-${format(new Date(), "yyyy-MM-dd")}.xlsx`
    XLSX.writeFile(workbook, fileName)
  }

  const exportToCSV = () => {
    const headers = [
      "Project",
      "Down Payment Amount",
      "Down Payment Expected Date",
      "Down Payment Paid Date",
      "Interim Payment Amount",
      "Interim Payment Expected Date",
      "Interim Payment Paid Date",
      "Final Payment Amount",
      "Final Payment Expected Date",
      "Final Payment Paid Date",
    ]

    const rows = filteredProjects.map((project) => {
      const milestones = project.milestones || []
      const downPayment = milestones.find((m) => m.kind === "선금")
      const midPayment = milestones.find((m) => m.kind === "중도금")
      const finalPayment = milestones.find((m) => m.kind === "잔금")

      return [
        project.name,
        downPayment?.amount ?? 0,
        downPayment?.dueDate ? format(new Date(downPayment.dueDate), "yyyy-MM-dd") : "",
        downPayment?.paidDate ? format(new Date(downPayment.paidDate), "yyyy-MM-dd") : "",
        midPayment?.amount ?? 0,
        midPayment?.dueDate ? format(new Date(midPayment.dueDate), "yyyy-MM-dd") : "",
        midPayment?.paidDate ? format(new Date(midPayment.paidDate), "yyyy-MM-dd") : "",
        finalPayment?.amount ?? 0,
        finalPayment?.dueDate ? format(new Date(finalPayment.dueDate), "yyyy-MM-dd") : "",
        finalPayment?.paidDate ? format(new Date(finalPayment.paidDate), "yyyy-MM-dd") : "",
      ]
    })

    const csvContent = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `settlement-list-${format(new Date(), "yyyy-MM-dd")}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleImport = () => {
    // TODO: Implement CSV import
    console.log("Import from CSV")
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Settlement List</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleImport}>
              <Upload className="h-4 w-4 mr-1" />
              Import CSV
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-1" />
                  Export
            </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={exportToXLSX}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Export as XLSX
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportToCSV}>
                  <FileText className="h-4 w-4 mr-2" />
                  Export as CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-muted">
              <tr>
                <th className="p-2 text-left font-medium border sticky left-0 bg-muted z-10">Project</th>
                <th className="p-2 text-right font-medium border">Down Payment</th>
                <th className="p-2 text-center font-medium border">Expected Date</th>
                <th className="p-2 text-center font-medium border">Paid Date</th>
                <th className="p-2 text-right font-medium border">Interim Payment</th>
                <th className="p-2 text-center font-medium border">Expected Date</th>
                <th className="p-2 text-center font-medium border">Paid Date</th>
                <th className="p-2 text-right font-medium border">Final Payment</th>
                <th className="p-2 text-center font-medium border">Expected Date</th>
                <th className="p-2 text-center font-medium border">Paid Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map((project) => {
                const milestones = project.milestones || []
                const downPayment = milestones.find((m) => m.kind === "선금")
                const midPayment = milestones.find((m) => m.kind === "중도금")
                const finalPayment = milestones.find((m) => m.kind === "잔금")

                return (
                  <tr key={project.id} className="hover:bg-muted/50 cursor-pointer">
                    <td className="p-2 border sticky left-0 bg-background font-medium">{project.name}</td>
                    <td className="p-2 text-right border">{downPayment ? formatCurrency(downPayment.amount) : "-"}</td>
                    <td className="p-2 text-center border">
                      {downPayment?.dueDate ? format(new Date(downPayment.dueDate), "MMM dd, yyyy") : "-"}
                    </td>
                    <td className="p-2 text-center border">
                      {downPayment?.paidDate ? format(new Date(downPayment.paidDate), "MMM dd, yyyy") : "-"}
                    </td>
                    <td className="p-2 text-right border">{midPayment ? formatCurrency(midPayment.amount) : "-"}</td>
                    <td className="p-2 text-center border">
                      {midPayment?.dueDate ? format(new Date(midPayment.dueDate), "MMM dd, yyyy") : "-"}
                    </td>
                    <td className="p-2 text-center border">
                      {midPayment?.paidDate ? format(new Date(midPayment.paidDate), "MMM dd, yyyy") : "-"}
                    </td>
                    <td className="p-2 text-right border">
                      {finalPayment ? formatCurrency(finalPayment.amount) : "-"}
                    </td>
                    <td className="p-2 text-center border">
                      {finalPayment?.dueDate ? format(new Date(finalPayment.dueDate), "MMM dd, yyyy") : "-"}
                    </td>
                    <td className="p-2 text-center border">
                      {finalPayment?.paidDate ? format(new Date(finalPayment.paidDate), "MMM dd, yyyy") : "-"}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
