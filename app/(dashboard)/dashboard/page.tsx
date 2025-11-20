"use client"

import { useStore } from "@/lib/hooks/use-store"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { ResourceAllocationView } from "@/components/projects/resource-allocation-view"

export default function DashboardPage() {
  const { projects, people, timeEntries, contracts } = useStore()
  const { settings, updateSettings } = useSettings()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Status Board</h1>
        <p className="text-sm text-muted-foreground mt-1">View resource allocation and status</p>
      </div>

          <ResourceAllocationView
            projects={projects}
            people={people}
            timeEntries={timeEntries}
            settings={settings}
            contracts={contracts}
            onSaveFilters={async (prefs) => {
              await updateSettings({ resourceFilters: prefs })
            }}
          />
    </div>
  )
}
