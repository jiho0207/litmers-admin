"use client"

import { useState, useMemo } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useStore } from "@/lib/hooks/use-store"
import { formatDateTime } from "@/lib/utils/format"
import type { EntityType, AuditAction } from "@/lib/types"
import { Search } from "lucide-react"

const entityColors: Record<EntityType, string> = {
  Company: "bg-blue-100 text-blue-800",
  Person: "bg-green-100 text-green-800",
  Contract: "bg-purple-100 text-purple-800",
  Project: "bg-orange-100 text-orange-800",
  WorkItem: "bg-yellow-100 text-yellow-800",
  Milestone: "bg-pink-100 text-pink-800",
  Setting: "bg-gray-100 text-gray-800",
}

const actionColors: Record<AuditAction, string> = {
  CREATE: "bg-green-100 text-green-800",
  UPDATE: "bg-blue-100 text-blue-800",
  DELETE: "bg-red-100 text-red-800",
}

export default function AuditPage() {
  const { auditLogs } = useStore()
  const [searchQuery, setSearchQuery] = useState("")
  const [entityTypeFilter, setEntityTypeFilter] = useState("all")
  const [actionFilter, setActionFilter] = useState("all")

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      if (searchQuery && !log.message.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false
      }
      if (entityTypeFilter !== "all" && log.entityType !== entityTypeFilter) {
        return false
      }
      if (actionFilter !== "all" && log.action !== actionFilter) {
        return false
      }
      return true
    })
  }, [auditLogs, searchQuery, entityTypeFilter, actionFilter])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Change Log</h1>
        <p className="text-sm text-muted-foreground mt-1">Total {filteredLogs.length} change records</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="search"
                  type="search"
                  placeholder="Search message..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="entityType">Entity Type</Label>
              <Select value={entityTypeFilter} onValueChange={setEntityTypeFilter}>
                <SelectTrigger id="entityType">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="Company">Company</SelectItem>
                  <SelectItem value="Person">Person</SelectItem>
                  <SelectItem value="Contract">Contract</SelectItem>
                  <SelectItem value="Project">Project</SelectItem>
                  <SelectItem value="WorkItem">WorkItem</SelectItem>
                  <SelectItem value="Milestone">Milestone</SelectItem>
                  <SelectItem value="Setting">Setting</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="action">Action</Label>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger id="action">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="CREATE">CREATE</SelectItem>
                  <SelectItem value="UPDATE">UPDATE</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">No change records found.</p>
            </CardContent>
          </Card>
        ) : (
          filteredLogs.map((log, index) => (
            <Card key={`${log.id}-${index}`}>
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <div className="flex gap-2">
                    <Badge variant="outline" className={entityColors[log.entityType]}>
                      {log.entityType}
                    </Badge>
                    <Badge variant="outline" className={actionColors[log.action]}>
                      {log.action}
                    </Badge>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{log.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {log.actor} · {formatDateTime(log.at)}
                    </p>
                    {log.diff.length > 0 && (
                      <div className="mt-3 space-y-1">
                        {log.diff.map((d, idx) => (
                          <div key={idx} className="text-xs font-mono bg-muted p-2 rounded">
                            <span className="text-muted-foreground">{d.field}:</span>{" "}
                            <span className="text-red-600">{JSON.stringify(d.before)}</span> →{" "}
                            <span className="text-green-600">{JSON.stringify(d.after)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
