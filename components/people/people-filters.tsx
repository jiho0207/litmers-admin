"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

interface PeopleFiltersProps {
  filters: {
    search: string
    role: string
    contractType: string
    active: string
  }
  onFilterChange: (key: string, value: string) => void
  onClearFilters: () => void
}

export function PeopleFilters({ filters, onFilterChange, onClearFilters }: PeopleFiltersProps) {
  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-foreground">{"filter"}</h3>
        <Button variant="ghost" size="sm" onClick={onClearFilters} className="h-8 gap-2">
          <X className="h-3 w-3" />
          초기화
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="search">search</Label>
          <Input
            id="search"
            placeholder="이름 검색..."
            value={filters.search}
            onChange={(e) => onFilterChange("search", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="role">role</Label>
          <Select value={filters.role} onValueChange={(value) => onFilterChange("role", value)}>
            <SelectTrigger id="role">
              <SelectValue placeholder="전체" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체</SelectItem>
              <SelectItem value="PM">PM</SelectItem>
              <SelectItem value="Designer">Designer</SelectItem>
              <SelectItem value="Dev">Dev</SelectItem>
              <SelectItem value="No-code">No-code</SelectItem>
              <SelectItem value="QA">QA</SelectItem>
              <SelectItem value="Sales">Sales</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="contractType">type  </Label>
          <Select value={filters.contractType} onValueChange={(value) => onFilterChange("contractType", value)}>
            <SelectTrigger id="contractType">
              <SelectValue placeholder="전체" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체</SelectItem>
              <SelectItem value="정규직">정규직</SelectItem>
              <SelectItem value="계약직">계약직</SelectItem>
              <SelectItem value="프리랜서">프리랜서</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="active">status</Label>
          <Select value={filters.active} onValueChange={(value) => onFilterChange("active", value)}>
            <SelectTrigger id="active">
              <SelectValue placeholder="전체" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체</SelectItem>
              <SelectItem value="true">활성</SelectItem>
              <SelectItem value="false">비활성</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
