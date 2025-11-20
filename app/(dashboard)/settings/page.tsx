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
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { usePeopleQuery } from "@/lib/hooks/api/use-people"
import {
  useWorkItemTemplates,
  useCreateWorkItemTemplate,
  useDeleteWorkItemTemplate,
} from "@/lib/hooks/api/use-work-item-templates"
import type { WorkItemTemplateItem } from "@/lib/types"

export default function SettingsPage() {
  const { settings, updateSettings, isUpdating } = useSettings()
  const { toast } = useToast()
  const { data: people = [] } = usePeopleQuery()
  const { data: templates = [], isLoading: templatesLoading } = useWorkItemTemplates()
  const createTemplate = useCreateWorkItemTemplate()
  const deleteTemplate = useDeleteWorkItemTemplate()

  const [newProjectType, setNewProjectType] = useState("")
  const [newDevMode, setNewDevMode] = useState("")
  const [newTag, setNewTag] = useState("")
  const [templateName, setTemplateName] = useState("")
  const [templateTypes, setTemplateTypes] = useState<string[]>([])
  const [templateItems, setTemplateItems] = useState<WorkItemTemplateItem[]>([])
  const [draftItem, setDraftItem] = useState<WorkItemTemplateItem>({
    role: "PM",
    title: "",
    workloadPct: 100,
    durationDays: 5,
  })
  const [calendarMonthKey, setCalendarMonthKey] = useState<string>(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  })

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

  const handleWorkDaysChange = async (days: string[], monthKey: string) => {
    if (!settings) return
    try {
      // Update the specified month's work days
      await updateSettings({
        workDaysByMonth: {
          ...settings.workDaysByMonth,
          [monthKey]: days,
        },
      })
      toast({
        title: "Saved Successfully",
        description: "Workdays have been updated.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update work days.",
        variant: "destructive",
      })
    }
  }

  const toggleTemplateType = (type: string) => {
    setTemplateTypes((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]))
  }

  const handleAddTemplateItem = () => {
    if (!draftItem.title.trim()) {
      toast({
        title: "Item Title Required",
        description: "Please enter a task name before adding.",
        variant: "destructive",
      })
      return
    }
    setTemplateItems((prev) => [...prev, { ...draftItem, title: draftItem.title.trim() }])
    setDraftItem({ role: draftItem.role, title: "", workloadPct: 100, durationDays: 5 })
  }

  const handleRemoveTemplateItem = (index: number) => {
    setTemplateItems((prev) => prev.filter((_, i) => i !== index))
  }

  const handleCreateTemplate = async () => {
    if (!templateName.trim()) {
      toast({ title: "Template Name Required", description: "Please enter a name.", variant: "destructive" })
      return
    }
    if (templateItems.length === 0) {
      toast({
        title: "Add Template Items",
        description: "Add at least one task to the template.",
        variant: "destructive",
      })
      return
    }
    try {
      await createTemplate.mutateAsync({
        name: templateName.trim(),
        projectTypes: templateTypes,
        items: templateItems,
      })
      setTemplateName("")
      setTemplateTypes([])
      setTemplateItems([])
      toast({ title: "Template Saved", description: "Work item template created successfully." })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create template.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTemplate = async (id: string) => {
    try {
      await deleteTemplate.mutateAsync(id)
      toast({ title: "Deleted", description: "Template removed." })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete template.",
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
            <WorkDayCalendar
              selectedDays={settings.workDaysByMonth[calendarMonthKey] ?? []}
              onDaysChange={handleWorkDaysChange}
              onMonthChange={setCalendarMonthKey}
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

      <Card>
        <CardHeader>
          <CardTitle>Work Item Templates</CardTitle>
          <CardDescription>Create reusable task bundles for fast project planning.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Template Name</Label>
                <Input value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="e.g. Discovery Sprint" />
              </div>
              <div className="space-y-2">
                <Label>Target Project Types</Label>
                <div className="flex flex-wrap gap-2">
                  {settings.projectTypes.map((type) => (
                    <Button
                      key={type}
                      type="button"
                      size="sm"
                      variant={templateTypes.includes(type) ? "default" : "outline"}
                      onClick={() => toggleTemplateType(type)}
                    >
                      {type}
                    </Button>
                  ))}
                  {settings.projectTypes.length === 0 && <p className="text-xs text-muted-foreground">Define project types first.</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Add Template Item</Label>
                <div className="space-y-3 rounded-lg border p-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Role</Label>
                      <Select value={draftItem.role} onValueChange={(value) => setDraftItem((prev) => ({ ...prev, role: value as any }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["PM", "Designer", "Dev", "No-code", "QA", "Sales"].map((role) => (
                            <SelectItem key={role} value={role}>
                              {role}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Default Assignee</Label>
                      <Select
                        value={draftItem.assigneeId ?? "UNASSIGNED"}
                        onValueChange={(value) =>
                          setDraftItem((prev) => ({
                            ...prev,
                            assigneeId: value === "UNASSIGNED" ? undefined : value,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Unassigned" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                          {people.map((person) => (
                            <SelectItem key={person.id} value={person.id}>
                              {person.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Task Title</Label>
                    <Input value={draftItem.title} onChange={(e) => setDraftItem((prev) => ({ ...prev, title: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Workload %</Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={draftItem.workloadPct}
                        onChange={(e) => setDraftItem((prev) => ({ ...prev, workloadPct: Number(e.target.value) }))}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Duration (days)</Label>
                      <Input
                        type="number"
                        min="1"
                        value={draftItem.durationDays}
                        onChange={(e) => setDraftItem((prev) => ({ ...prev, durationDays: Number(e.target.value) }))}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Notes</Label>
                    <Textarea rows={2} value={draftItem.notes ?? ""} onChange={(e) => setDraftItem((prev) => ({ ...prev, notes: e.target.value }))} />
                  </div>
                  <Button type="button" size="sm" onClick={handleAddTemplateItem}>
                    Add Item
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Template Items</Label>
                {templateItems.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No items added.</p>
                ) : (
                  <div className="space-y-2">
                    {templateItems.map((item, index) => (
                      <div key={`${item.title}-${index}`} className="flex items-center justify-between rounded-md border p-2">
                        <div>
                          <p className="text-sm font-medium">{item.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.role} · {item.workloadPct}% · {item.durationDays}d
                          </p>
                        </div>
                        <Button size="icon" variant="ghost" onClick={() => handleRemoveTemplateItem(index)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <Button onClick={handleCreateTemplate} disabled={createTemplate.isPending}>
                {createTemplate.isPending ? "Saving..." : "Save Template"}
              </Button>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold">Existing Templates</h3>
              {templatesLoading ? (
                <p className="text-sm text-muted-foreground">Loading templates...</p>
              ) : templates.length === 0 ? (
                <p className="text-sm text-muted-foreground">No templates created.</p>
              ) : (
                templates.map((template) => (
                  <div key={template.id} className="rounded-lg border p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">{template.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Types: {template.projectTypes.length ? template.projectTypes.join(", ") : "All"}
                        </p>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => handleDeleteTemplate(template.id)}>
                        Delete
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {template.items.map((item, index) => (
                        <div key={`${template.id}-${index}`} className="rounded-md bg-muted/40 p-2 text-sm">
                          <div className="flex items-center justify-between">
                            <span>{item.title}</span>
                            <span className="text-xs text-muted-foreground">
                              {item.role} · {item.workloadPct}% · {item.durationDays}d
                            </span>
                          </div>
                          {item.notes && <p className="text-xs text-muted-foreground mt-1">{item.notes}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
