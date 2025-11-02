"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, Upload } from "lucide-react"
import { formatCurrency } from "@/lib/utils/format"
import { format } from "date-fns"
import type { Project } from "@/lib/types"

interface SettlementListProps {
  filteredProjects: Project[]
}

export function SettlementList({ filteredProjects }: SettlementListProps) {
  const handleExport = () => {
    // TODO: Implement XLSX export
    console.log("Export to XLSX")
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
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-1" />
              Export XLSX
            </Button>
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
                const downPayment = project.milestones.find((m) => m.kind === "선금")
                const midPayment = project.milestones.find((m) => m.kind === "중도금")
                const finalPayment = project.milestones.find((m) => m.kind === "잔금")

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
