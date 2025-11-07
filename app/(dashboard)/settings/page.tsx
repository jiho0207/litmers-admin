"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Plus, X } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { WorkDayCalendar } from "@/components/settings/work-day-calendar"
import { useSettingsQuery, useUpdateSettingsMutation } from "@/lib/hooks/use-settings"
import type { Settings } from "@/lib/types"
import type { SettingsUpdateInput } from "@/lib/validation/settings"

type SuccessMessage = {
  title: string
  description?: string
}

const mergeSettings = (current: Settings, updates: Partial<SettingsUpdateInput>): Settings => {
  const next = { ...current }

  if (updates.projectTypes !== undefined) {
    next.projectTypes = updates.projectTypes
  }
  if (updates.devModes !== undefined) {
    next.devModes = updates.devModes
  }
  if (updates.tags !== undefined) {
    next.tags = updates.tags
  }
  if (updates.workHoursPerDay !== undefined) {
    next.workHoursPerDay = updates.workHoursPerDay
  }
  if (updates.workDaysThisMonth !== undefined) {
    next.workDaysThisMonth = updates.workDaysThisMonth
  }

  return next
}

export default function SettingsPage() {
  const { toast } = useToast()
  const { data: fetchedSettings, isLoading, isError, error } = useSettingsQuery()
  const updateMutation = useUpdateSettingsMutation()

  const [localSettings, setLocalSettings] = useState<Settings | null>(null)
  const [newProjectType, setNewProjectType] = useState("")
  const [newDevMode, setNewDevMode] = useState("")
  const [newTag, setNewTag] = useState("")

  useEffect(() => {
    if (fetchedSettings) {
      setLocalSettings(fetchedSettings)
    }
  }, [fetchedSettings])

  const isSaving = updateMutation.isPending
  const loadErrorMessage = useMemo(() => {
    if (error instanceof Error) {
      return error.message
    }
    if (typeof error === "string") {
      return error
    }
    return "Failed to load settings."
  }, [error])

  const applyUpdate = async (updates: Partial<SettingsUpdateInput>, successMessage?: SuccessMessage) => {
    if (!localSettings) return false

    const previous = localSettings
    const optimistic = mergeSettings(previous, updates)
    setLocalSettings(optimistic)

    try {
      const updated = await updateMutation.mutateAsync(updates)
      setLocalSettings(updated)

      if (successMessage) {
        toast({
          title: successMessage.title,
          description: successMessage.description,
        })
      }

      return true
    } catch (err) {
      setLocalSettings(previous)
      toast({
        title: "Update Failed",
        description: err instanceof Error ? err.message : "설정을 저장하는 중 문제가 발생했습니다.",
        variant: "destructive",
      })
      return false
    }
  }

  const handleAddProjectType = async () => {
    if (!localSettings || isSaving) return
    const trimmed = newProjectType.trim()
    if (!trimmed) return
    if (localSettings.projectTypes.includes(trimmed)) {
      toast({
        title: "Duplicate Item",
        description: "This project type already exists.",
        variant: "destructive",
      })
      return
    }

    const success = await applyUpdate(
      { projectTypes: [...localSettings.projectTypes, trimmed] },
      {
        title: "Added Successfully",
        description: "Project type has been added.",
      },
    )

    if (success) {
      setNewProjectType("")
    }
  }

  const handleRemoveProjectType = async (type: string) => {
    if (!localSettings || isSaving) return

    await applyUpdate(
      { projectTypes: localSettings.projectTypes.filter((t) => t !== type) },
      {
        title: "Deleted Successfully",
        description: "Project type has been deleted.",
      },
    )
  }

  const handleAddDevMode = async () => {
    if (!localSettings || isSaving) return
    const trimmed = newDevMode.trim()
    if (!trimmed) return
    if (localSettings.devModes.includes(trimmed)) {
      toast({
        title: "Duplicate Item",
        description: "This development mode already exists.",
        variant: "destructive",
      })
      return
    }

    const success = await applyUpdate(
      { devModes: [...localSettings.devModes, trimmed] },
      {
        title: "Added Successfully",
        description: "Development mode has been added.",
      },
    )

    if (success) {
      setNewDevMode("")
    }
  }

  const handleRemoveDevMode = async (mode: string) => {
    if (!localSettings || isSaving) return

    await applyUpdate(
      { devModes: localSettings.devModes.filter((m) => m !== mode) },
      {
        title: "Deleted Successfully",
        description: "Development mode has been deleted.",
      },
    )
  }

  const handleAddTag = async () => {
    if (!localSettings || isSaving) return
    const trimmed = newTag.trim()
    if (!trimmed) return
    if (localSettings.tags.includes(trimmed)) {
      toast({
        title: "Duplicate Item",
        description: "This tag already exists.",
        variant: "destructive",
      })
      return
    }

    const success = await applyUpdate(
      { tags: [...localSettings.tags, trimmed] },
      {
        title: "Added Successfully",
        description: "Tag has been added.",
      },
    )

    if (success) {
      setNewTag("")
    }
  }

  const handleRemoveTag = async (tag: string) => {
    if (!localSettings || isSaving) return

    await applyUpdate(
      { tags: localSettings.tags.filter((t) => t !== tag) },
      {
        title: "Deleted Successfully",
        description: "Tag has been deleted.",
      },
    )
  }

  const handleWorkHoursChange = async (input: string) => {
    if (!localSettings || isSaving) return

    const parsed = Number(input)

    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1 || parsed > 24) {
      toast({
        title: "Invalid Input",
        description: "Work hours must be an integer between 1 and 24.",
        variant: "destructive",
      })
      return
    }

    await applyUpdate(
      { workHoursPerDay: parsed },
      {
        title: "Saved Successfully",
        description: "Daily work hours have been updated.",
      },
    )
  }

  const handleWorkDaysChange = (days: string[]) => {
    if (!localSettings || isSaving) return

    void applyUpdate({ workDaysThisMonth: days })
  }

  if (isLoading && !localSettings) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Loading settings…</p>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
          <p className="text-sm text-destructive mt-1">{loadErrorMessage}</p>
        </div>
      </div>
    )
  }

  if (!localSettings) {
    return null
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage master data and work settings</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Work Settings</CardTitle>
          <CardDescription>Configure work hours and workdays used for cost calculations.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="workHours">Daily Work Hours</Label>
            <div className="flex gap-2 items-center">
              <Input
                id="workHours"
                type="number"
                min="1"
                max="24"
                value={localSettings.workHoursPerDay}
                onChange={(e) => handleWorkHoursChange(e.target.value)}
                className="w-32"
              />
              <span className="text-sm text-muted-foreground">hours</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Workdays This Month</Label>
            <WorkDayCalendar
              selectedDays={localSettings.workDaysThisMonth}
              onDaysChange={handleWorkDaysChange}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Project Types</CardTitle>
          <CardDescription>Manage project types used in contracts.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="New project type..."
              value={newProjectType}
              onChange={(e) => setNewProjectType(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleAddProjectType()}
              disabled={isSaving}
            />
            <Button onClick={handleAddProjectType} className="gap-2" disabled={isSaving}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {localSettings.projectTypes.map((type) => (
              <Badge key={type} variant="secondary" className="gap-2 pr-1">
                {type}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => void handleRemoveProjectType(type)}
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  disabled={isSaving}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Development Modes</CardTitle>
          <CardDescription>Manage development modes used in contracts.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="New development mode..."
              value={newDevMode}
              onChange={(e) => setNewDevMode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleAddDevMode()}
              disabled={isSaving}
            />
            <Button onClick={handleAddDevMode} className="gap-2" disabled={isSaving}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {localSettings.devModes.map((mode) => (
              <Badge key={mode} variant="secondary" className="gap-2 pr-1">
                {mode}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => void handleRemoveDevMode(mode)}
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  disabled={isSaving}
                >
                  <X className="h-3 w-3" />
                </Button>
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tags</CardTitle>
          <CardDescription>Manage tags used for contract classification.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="New tag..."
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleAddTag()}
              disabled={isSaving}
            />
            <Button onClick={handleAddTag} className="gap-2" disabled={isSaving}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {localSettings.tags.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tags available.</p>
            ) : (
              localSettings.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-2 pr-1">
                  {tag}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => void handleRemoveTag(tag)}
                    className="h-4 w-4 p-0 hover:bg-transparent"
                    disabled={isSaving}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
