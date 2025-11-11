"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Plus, X } from "lucide-react"
import { useSettings } from "@/lib/hooks/api/use-settings"
import { useToast } from "@/hooks/use-toast"
import { WorkDayCalendar } from "@/components/settings/work-day-calendar"

export default function SettingsPage() {
  const { settings, updateSettings, isUpdating } = useSettings()
  const { toast } = useToast()

  const [newProjectType, setNewProjectType] = useState("")
  const [newDevMode, setNewDevMode] = useState("")
  const [newTag, setNewTag] = useState("")

  const handleAddProjectType = async () => {
    if (!newProjectType.trim() || !settings) return
    if (settings.projectTypes.includes(newProjectType.trim())) {
      toast({
        title: "Duplicate Item",
        description: "This project type already exists.",
        variant: "destructive",
      })
      return
    }
    try {
      await updateSettings({ projectTypes: [...settings.projectTypes, newProjectType.trim()] })
      setNewProjectType("")
      toast({
        title: "Added Successfully",
        description: "Project type has been added.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add project type.",
        variant: "destructive",
      })
    }
  }

  const handleRemoveProjectType = async (type: string) => {
    if (!settings) return
    try {
      await updateSettings({
        projectTypes: settings.projectTypes.filter((t) => t !== type),
      })
      toast({
        title: "Deleted Successfully",
        description: "Project type has been deleted.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete project type.",
        variant: "destructive",
      })
    }
  }

  const handleAddDevMode = async () => {
    if (!newDevMode.trim() || !settings) return
    if (settings.devModes.includes(newDevMode.trim())) {
      toast({
        title: "Duplicate Item",
        description: "This development mode already exists.",
        variant: "destructive",
      })
      return
    }
    try {
      await updateSettings({ devModes: [...settings.devModes, newDevMode.trim()] })
      setNewDevMode("")
      toast({
        title: "Added Successfully",
        description: "Development mode has been added.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add development mode.",
        variant: "destructive",
      })
    }
  }

  const handleRemoveDevMode = async (mode: string) => {
    if (!settings) return
    try {
      await updateSettings({
        devModes: settings.devModes.filter((m) => m !== mode),
      })
      toast({
        title: "Deleted Successfully",
        description: "Development mode has been deleted.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete development mode.",
        variant: "destructive",
      })
    }
  }

  const handleAddTag = async () => {
    if (!newTag.trim() || !settings) return
    if (settings.tags.includes(newTag.trim())) {
      toast({
        title: "Duplicate Item",
        description: "This tag already exists.",
        variant: "destructive",
      })
      return
    }
    try {
      await updateSettings({ tags: [...settings.tags, newTag.trim()] })
      setNewTag("")
      toast({
        title: "Added Successfully",
        description: "Tag has been added.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add tag.",
        variant: "destructive",
      })
    }
  }

  const handleRemoveTag = async (tag: string) => {
    if (!settings) return
    try {
      await updateSettings({
        tags: settings.tags.filter((t) => t !== tag),
      })
      toast({
        title: "Deleted Successfully",
        description: "Tag has been deleted.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete tag.",
        variant: "destructive",
      })
    }
  }

  const handleWorkHoursChange = async (hours: number) => {
    if (hours < 1 || hours > 24) {
      toast({
        title: "Invalid Input",
        description: "Work hours must be between 1 and 24.",
        variant: "destructive",
      })
      return
    }
    try {
      await updateSettings({ workHoursPerDay: hours })
      toast({
        title: "Saved Successfully",
        description: "Daily work hours have been updated.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update work hours.",
        variant: "destructive",
      })
    }
  }

  const handleWorkDaysChange = async (days: string[]) => {
    try {
      await updateSettings({ workDaysThisMonth: days })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update work days.",
        variant: "destructive",
      })
    }
  }

  if (!settings) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Loading...</p>
        </div>
      </div>
    )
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
                value={settings.workHoursPerDay}
                onChange={(e) => handleWorkHoursChange(Number(e.target.value))}
                className="w-32"
                disabled={isUpdating}
              />
              <span className="text-sm text-muted-foreground">hours</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Workdays This Month</Label>
            <WorkDayCalendar selectedDays={settings.workDaysThisMonth} onDaysChange={handleWorkDaysChange} />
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
              onKeyDown={(e) => e.key === "Enter" && handleAddProjectType()}
              disabled={isUpdating}
            />
            <Button onClick={handleAddProjectType} className="gap-2" disabled={isUpdating}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {settings.projectTypes.map((type) => (
              <Badge key={type} variant="secondary" className="gap-2 pr-1">
                {type}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveProjectType(type)}
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  disabled={isUpdating}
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
              onKeyDown={(e) => e.key === "Enter" && handleAddDevMode()}
              disabled={isUpdating}
            />
            <Button onClick={handleAddDevMode} className="gap-2" disabled={isUpdating}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {settings.devModes.map((mode) => (
              <Badge key={mode} variant="secondary" className="gap-2 pr-1">
                {mode}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveDevMode(mode)}
                  className="h-4 w-4 p-0 hover:bg-transparent"
                  disabled={isUpdating}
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
              onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
              disabled={isUpdating}
            />
            <Button onClick={handleAddTag} className="gap-2" disabled={isUpdating}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {settings.tags.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tags available.</p>
            ) : (
              settings.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-2 pr-1">
                  {tag}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveTag(tag)}
                    className="h-4 w-4 p-0 hover:bg-transparent"
                    disabled={isUpdating}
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
