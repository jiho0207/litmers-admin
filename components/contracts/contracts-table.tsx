"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowUpDown, Download } from "lucide-react"
import type { Contract } from "@/lib/types"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import { getContractStatus, getUnpaidAmount } from "@/lib/utils/contract-status"

interface ContractsTableProps {
  contracts: Contract[]
  companies: Array<{ id: string; name: string }>
  people: Array<{ id: string; name: string }>
  onRowClick: (contract: Contract) => void
}

type SortField = "projectName" | "amount" | "startDate" | "expectedEndDate"
type SortDirection = "asc" | "desc"

const statusColors = {
  Scheduled: "bg-blue-100 text-blue-800",
  "In Progress": "bg-green-100 text-green-800",
  Completed: "bg-gray-100 text-gray-800",
  Overdue: "bg-red-100 text-red-800",
}

export function ContractsTable({ contracts, companies, people, onRowClick }: ContractsTableProps) {
  const [sortField, setSortField] = useState<SortField>("startDate")
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc")

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("desc")
    }
  }

  const sortedContracts = [...contracts].sort((a, b) => {
    let aValue: any = a[sortField]
    let bValue: any = b[sortField]

    if (sortField === "startDate" || sortField === "expectedEndDate") {
      aValue = aValue ? new Date(aValue).getTime() : 0
      bValue = bValue ? new Date(bValue).getTime() : 0
    }

    if (aValue < bValue) return sortDirection === "asc" ? -1 : 1
    if (aValue > bValue) return sortDirection === "asc" ? 1 : -1
    return 0
  })

  const exportToCSV = () => {
    const headers = [
      "Project",
      "Client",
      "Sales",
      "PM",
      "Contract Price",
      "Start Date",
      "Expected End Date",
      "Unpaid",
      "Status",
    ]
    const rows = sortedContracts.map((contract) => {
      const company = companies.find((c) => c.id === contract.companyId)
      const sales = people.find((p) => p.id === contract.salesOwnerId)
      const pm = contract.pmOwnerId ? people.find((p) => p.id === contract.pmOwnerId) : null
      const status = getContractStatus(contract)
      const unpaid = getUnpaidAmount(contract)

      return [
        contract.projectName,
        company?.name || "-",
        sales?.name || "-",
        pm?.name || "-",
        contract.amount,
        formatDate(contract.startDate),
        formatDate(contract.expectedEndDate),
        unpaid,
        status,
      ]
    })

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `contracts_${new Date().toISOString().split("T")[0]}.csv`
    link.click()
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={exportToCSV} className="gap-2 bg-transparent">
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <Button variant="ghost" size="sm" onClick={() => handleSort("projectName")} className="gap-1">
                  Project Name
                  <ArrowUpDown className="h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Sales</TableHead>
              <TableHead>PM</TableHead>
              <TableHead className="text-right">
                <Button variant="ghost" size="sm" onClick={() => handleSort("amount")} className="gap-1">
                  Contract Price
                  <ArrowUpDown className="h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>
                <Button variant="ghost" size="sm" onClick={() => handleSort("startDate")} className="gap-1">
                  Start Date
                  <ArrowUpDown className="h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>
                <Button variant="ghost" size="sm" onClick={() => handleSort("expectedEndDate")} className="gap-1">
                  Expected End Date
                  <ArrowUpDown className="h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead className="text-right">Unpaid</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedContracts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center text-muted-foreground">
                  No contracts found.
                </TableCell>
              </TableRow>
            ) : (
              sortedContracts.map((contract) => {
                const company = companies.find((c) => c.id === contract.companyId)
                const sales = people.find((p) => p.id === contract.salesOwnerId)
                const pm = contract.pmOwnerId ? people.find((p) => p.id === contract.pmOwnerId) : null
                const status = getContractStatus(contract)
                const unpaid = getUnpaidAmount(contract)

                return (
                  <TableRow
                    key={contract.id}
                    className="cursor-pointer hover:bg-accent"
                    onClick={() => onRowClick(contract)}
                  >
                    <TableCell className="font-medium">{contract.projectName}</TableCell>
                    <TableCell>{company?.name || "-"}</TableCell>
                    <TableCell>{sales?.name || "-"}</TableCell>
                    <TableCell>{pm?.name || "-"}</TableCell>
                    <TableCell className="text-right">{formatCurrency(contract.amount)}</TableCell>
                    <TableCell>{formatDate(contract.startDate)}</TableCell>
                    <TableCell>{formatDate(contract.expectedEndDate)}</TableCell>
                    <TableCell className="text-right">
                      {unpaid > 0 ? <span className="font-medium text-red-600">{formatCurrency(unpaid)}</span> : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusColors[status]}>
                        {status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
