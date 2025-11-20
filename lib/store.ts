// In-memory data store with audit logging

import {
  DEFAULT_RESOURCE_FILTERS,
  type AuditLog,
  type Settings,
  type AuditAction,
  type EntityType,
  type AuditDiff,
} from "./types"
import type {
  Company,
  Person,
  Contract,
  Project,
  TimeEntry,
} from "./types"

class DataStore {
  companies: Company[] = []
  people: Person[] = []
  contracts: Contract[] = []
  projects: Project[] = []
  auditLogs: AuditLog[] = []
  timeEntries: TimeEntry[] = []
  settings: Settings = {
    projectTypes: ["디자인", "코드", "버블", "기획"],
    devModes: ["JavaScript", "Node", "No-code", "Python"],
    tags: [],
    workHoursPerDay: 8,
    workDaysByMonth: {},
    resourceFilters: { ...DEFAULT_RESOURCE_FILTERS },
  }

  private listeners: Set<() => void> = new Set()

  subscribe(listener: () => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify() {
    this.listeners.forEach((listener) => listener())
  }

  // Audit logging
  private createAuditLog(
    entityType: EntityType,
    entityId: string,
    action: AuditAction,
    actor: string,
    diff: AuditDiff[] = [],
  ) {
    const message = this.generateAuditMessage(entityType, entityId, action, diff)
    const timestamp = new Date()
    const log: AuditLog = {
      id: `audit-${Date.now()}-${Math.random()}`,
      entityType,
      entityId,
      action,
      actor,
      actorId: undefined,
      at: timestamp,
      performedAt: timestamp,
      diff,
      message,
      oldValues: null,
      newValues: null,
      ipAddress: null,
      userAgent: null,
      sessionId: null,
    }
    this.auditLogs.unshift(log)
  }

  private generateAuditMessage(
    entityType: EntityType,
    entityId: string,
    action: AuditAction,
    diff: AuditDiff[],
  ): string {
    if (action === "CREATE") {
      return `${entityType}[${entityId}] created`
    }
    if (action === "DELETE") {
      return `${entityType}[${entityId}] deleted`
    }
    if (diff.length > 0) {
      const changes = diff.map((d) => `${d.field}: ${d.before} → ${d.after}`).join(", ")
      return `${entityType}[${entityId}] updated: ${changes}`
    }
    return `${entityType}[${entityId}] updated`
  }

  // Company operations
  addCompany(company: Company, actor = "system") {
    this.companies.push(company)
    this.createAuditLog("Company", company.id, "CREATE", actor)
    this.notify()
  }

  updateCompany(id: string, updates: Partial<Company>, actor = "system") {
    const index = this.companies.findIndex((c) => c.id === id)
    if (index !== -1) {
      const old = this.companies[index]
      const diff: AuditDiff[] = []
      Object.keys(updates).forEach((key) => {
        if (
          key !== "updatedAt" &&
          JSON.stringify(old[key as keyof Company]) !== JSON.stringify(updates[key as keyof Company])
        ) {
          diff.push({ field: key, before: old[key as keyof Company], after: updates[key as keyof Company] })
        }
      })
      this.companies[index] = { ...old, ...updates, updatedAt: new Date() }
      this.createAuditLog("Company", id, "UPDATE", actor, diff)
      this.notify()
    }
  }

  deleteCompany(id: string, actor = "system") {
    this.companies = this.companies.filter((c) => c.id !== id)
    this.createAuditLog("Company", id, "DELETE", actor)
    this.notify()
  }

  // Person operations
  addPerson(person: Person, actor = "system") {
    this.people.push(person)
    this.createAuditLog("Person", person.id, "CREATE", actor)
    this.notify()
  }

  updatePerson(id: string, updates: Partial<Person>, actor = "system") {
    const index = this.people.findIndex((p) => p.id === id)
    if (index !== -1) {
      const old = this.people[index]
      const diff: AuditDiff[] = []
      Object.keys(updates).forEach((key) => {
        if (
          key !== "updatedAt" &&
          JSON.stringify(old[key as keyof Person]) !== JSON.stringify(updates[key as keyof Person])
        ) {
          diff.push({ field: key, before: old[key as keyof Person], after: updates[key as keyof Person] })
        }
      })
      this.people[index] = { ...old, ...updates, updatedAt: new Date() }
      this.createAuditLog("Person", id, "UPDATE", actor, diff)
      this.notify()
    }
  }

  deletePerson(id: string, actor = "system") {
    this.people = this.people.filter((p) => p.id !== id)
    this.createAuditLog("Person", id, "DELETE", actor)
    this.notify()
  }

  // Contract operations
  addContract(contract: Contract, actor = "system") {
    this.contracts.push(contract)
    this.createAuditLog("Contract", contract.id, "CREATE", actor)
    this.notify()
  }

  updateContract(id: string, updates: Partial<Contract>, actor = "system") {
    const index = this.contracts.findIndex((c) => c.id === id)
    if (index !== -1) {
      const old = this.contracts[index]
      const diff: AuditDiff[] = []
      Object.keys(updates).forEach((key) => {
        if (
          key !== "updatedAt" &&
          JSON.stringify(old[key as keyof Contract]) !== JSON.stringify(updates[key as keyof Contract])
        ) {
          diff.push({ field: key, before: old[key as keyof Contract], after: updates[key as keyof Contract] })
        }
      })
      this.contracts[index] = { ...old, ...updates, updatedAt: new Date() }
      this.createAuditLog("Contract", id, "UPDATE", actor, diff)
      this.notify()
    }
  }

  deleteContract(id: string, actor = "system") {
    this.contracts = this.contracts.filter((c) => c.id !== id)
    this.createAuditLog("Contract", id, "DELETE", actor)
    this.notify()
  }

  // Project operations
  addProject(project: Project, actor = "system") {
    const normalizedProject: Project = {
      ...project,
      workItems: (project.workItems || []).map((item) => ({ ...item, projectId: project.id })),
    }
    this.projects.push(normalizedProject)
    this.createAuditLog("Project", project.id, "CREATE", actor)
    this.notify()
  }

  updateProject(id: string, updates: Partial<Project>, actor = "system") {
    const index = this.projects.findIndex((p) => p.id === id)
    if (index !== -1) {
      const old = this.projects[index]
       const normalizedUpdates: Partial<Project> = {
         ...updates,
         ...(updates.workItems
           ? { workItems: updates.workItems.map((item) => ({ ...item, projectId: id })) }
           : {}),
       }
      const diff: AuditDiff[] = []
      Object.keys(normalizedUpdates).forEach((key) => {
        if (
          key !== "updatedAt" &&
          JSON.stringify(old[key as keyof Project]) !== JSON.stringify(normalizedUpdates[key as keyof Project])
        ) {
          diff.push({ field: key, before: old[key as keyof Project], after: normalizedUpdates[key as keyof Project] })
        }
      })
      this.projects[index] = { ...old, ...normalizedUpdates, updatedAt: new Date() }
      this.createAuditLog("Project", id, "UPDATE", actor, diff)
      this.notify()
    }
  }

  deleteProject(id: string, actor = "system") {
    this.projects = this.projects.filter((p) => p.id !== id)
    this.createAuditLog("Project", id, "DELETE", actor)
    this.notify()
  }

  // Settings operations
  updateSettings(updates: Partial<Settings>, actor = "system") {
    const diff: AuditDiff[] = []
    Object.keys(updates).forEach((key) => {
      if (JSON.stringify(this.settings[key as keyof Settings]) !== JSON.stringify(updates[key as keyof Settings])) {
        diff.push({ field: key, before: this.settings[key as keyof Settings], after: updates[key as keyof Settings] })
      }
    })
    this.settings = { ...this.settings, ...updates }
    this.createAuditLog("Setting", "global", "UPDATE", actor, diff)
    this.notify()
  }

  // TimeEntry operations
  addTimeEntry(entry: TimeEntry, actor = "system") {
    this.timeEntries.push(entry)
    this.notify()
  }

  updateTimeEntry(id: string, updates: Partial<TimeEntry>, actor = "system") {
    const index = this.timeEntries.findIndex((e) => e.id === id)
    if (index !== -1) {
      const old = this.timeEntries[index]
      this.timeEntries[index] = { ...old, ...updates, updatedAt: new Date() }
      this.notify()
    }
  }

  deleteTimeEntry(id: string, actor = "system") {
    this.timeEntries = this.timeEntries.filter((e) => e.id !== id)
    this.notify()
  }

  getTimeEntriesForDate(assigneeId: string, date: string): TimeEntry[] {
    return this.timeEntries.filter((e) => e.assigneeId === assigneeId && e.date === date)
  }

  getTimeEntriesForWorkItem(workItemId: string): TimeEntry[] {
    return this.timeEntries.filter((e) => e.workItemId === workItemId)
  }
}

export const dataStore = new DataStore()
