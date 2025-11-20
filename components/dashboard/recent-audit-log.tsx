"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useStore } from "@/lib/hooks/use-store"
import { formatDateTime } from "@/lib/utils/format"
import type { EntityType } from "@/lib/types"

const entityColors: Record<EntityType, string> = {
  Company: "bg-blue-100 text-blue-800",
  Person: "bg-green-100 text-green-800",
  Contract: "bg-purple-100 text-purple-800",
  Project: "bg-orange-100 text-orange-800",
  WorkItem: "bg-yellow-100 text-yellow-800",
  Milestone: "bg-pink-100 text-pink-800",
  Setting: "bg-gray-100 text-gray-800",
}

export function RecentAuditLog() {
  const { auditLogs } = useStore()
  const recentLogs = auditLogs.slice(0, 20)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Changes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {recentLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No change history.</p>
          ) : (
            recentLogs.map((log, index) => (
              <div key={`${log.id}-${index}`} className="flex items-start gap-3 border-b border-border pb-3 last:border-0">
                <Badge variant="outline" className={entityColors[log.entityType]}>
                  {log.entityType}
                </Badge>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground">{log.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {log.actor} · {formatDateTime(log.at)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
