"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

interface ContractFiltersProps {
  filters: {
    search: string
    status: string
    contractType: string
    companyId: string
    salesOwnerId: string
    pmOwnerId: string
  }
  onFilterChange: (key: string, value: string) => void
  onClearFilters: () => void
  companies: Array<{ id: string; name: string }>
  people: Array<{ id: string; name: string; role: string }>
}

export function ContractFilters({ filters, onFilterChange, onClearFilters, companies, people }: ContractFiltersProps) {
  const salesPeople = people.filter((p) => p.role === "Sales")
  const pmPeople = people.filter((p) => p.role === "PM")

  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-foreground">Filters</h3>
        <Button variant="ghost" size="sm" onClick={onClearFilters} className="h-8 gap-2">
          <X className="h-3 w-3" />
          Reset
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            placeholder="Search project name..."
            value={filters.search}
            onChange={(e) => onFilterChange("search", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select value={filters.status} onValueChange={(value) => onFilterChange("status", value)}>
            <SelectTrigger id="status">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="예정">Scheduled</SelectItem>
              <SelectItem value="진행">In Progress</SelectItem>
              <SelectItem value="완료">Completed</SelectItem>
              <SelectItem value="연체">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="contractType">Contract Type</Label>
          <Select value={filters.contractType} onValueChange={(value) => onFilterChange("contractType", value)}>
            <SelectTrigger id="contractType">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="구독제">Subscription</SelectItem>
              <SelectItem value="턴키">Turnkey</SelectItem>
              <SelectItem value="유지보수">Maintenance</SelectItem>
              <SelectItem value="POC">POC</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="company">Client</Label>
          <Select value={filters.companyId} onValueChange={(value) => onFilterChange("companyId", value)}>
            <SelectTrigger id="company">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {companies.map((company) => (
                <SelectItem key={company.id} value={company.id}>
                  {company.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sales">Sales</Label>
          <Select value={filters.salesOwnerId} onValueChange={(value) => onFilterChange("salesOwnerId", value)}>
            <SelectTrigger id="sales">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {salesPeople.map((person) => (
                <SelectItem key={person.id} value={person.id}>
                  {person.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pm">PM</Label>
          <Select value={filters.pmOwnerId} onValueChange={(value) => onFilterChange("pmOwnerId", value)}>
            <SelectTrigger id="pm">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {pmPeople.map((person) => (
                <SelectItem key={person.id} value={person.id}>
                  {person.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
