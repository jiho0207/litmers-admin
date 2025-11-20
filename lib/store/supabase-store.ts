import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import {
  createCompany,
  createContract,
  createPerson,
  createProject,
  createTimeEntry,
  createWorkItem as createWorkItemRepo,
  deleteCompany as deleteCompanyRepo,
  deleteContract as deleteContractRepo,
  deletePerson as deletePersonRepo,
  deleteProject as deleteProjectRepo,
  deleteTimeEntry as deleteTimeEntryRepo,
  deleteWorkItem as deleteWorkItemRepo,
  fetchCompanies,
  fetchContracts,
  fetchAllTimeEntries,
  fetchPeople,
  fetchProjects,
  fetchSettings,
  fetchTimeEntriesByDate,
  fetchTimeEntriesByWorkItem,
  updateCompany as updateCompanyRepo,
  updateContract as updateContractRepo,
  updatePerson as updatePersonRepo,
  updateProject as updateProjectRepo,
  updateSettingsRow,
  updateTimeEntry as updateTimeEntryRepo,
  updateWorkItem as updateWorkItemRepo,
} from "@/lib/supabase/repositories"
import type { Database } from "@/lib/supabase/types.gen"
import { DEFAULT_RESOURCE_FILTERS, type AuditLog, type Company, type Contract, type Person, type Project, type Settings, type TimeEntry, type WorkItem } from "@/lib/types"
import { getTotalWorkdays } from "@/lib/time-entry/workdays"

type Listener = () => void

export interface IDataStore {
  companies: Company[]
  people: Person[]
  contracts: Contract[]
  projects: Project[]
  auditLogs: AuditLog[]
  timeEntries: TimeEntry[]
  settings: Settings

  subscribe(listener: Listener): () => void
  addCompany(company: Company, actor?: string): Promise<void>
  updateCompany(id: string, updates: Partial<Company>, actor?: string): Promise<void>
  deleteCompany(id: string, actor?: string): Promise<void>

  addPerson(person: Person, actor?: string): Promise<void>
  updatePerson(id: string, updates: Partial<Person>, actor?: string): Promise<void>
  deletePerson(id: string, actor?: string): Promise<void>

  addContract(contract: Contract, actor?: string): Promise<void>
  updateContract(id: string, updates: Partial<Contract>, actor?: string): Promise<void>
  deleteContract(id: string, actor?: string): Promise<void>

  addProject(project: Project, actor?: string): Promise<void>
  updateProject(id: string, updates: Partial<Project>, actor?: string): Promise<void>
  deleteProject(id: string, actor?: string): Promise<void>
  addWorkItem(projectId: string, workItem: Omit<WorkItem, "id"> | WorkItem, actor?: string): Promise<void>
  updateWorkItem(projectId: string, workItemId: string, updates: Partial<WorkItem>, actor?: string): Promise<void>
  deleteWorkItem(projectId: string, workItemId: string, actor?: string): Promise<void>

  updateSettings(updates: Partial<Settings>, actor?: string): Promise<void>

  addTimeEntry(entry: TimeEntry, actor?: string): Promise<void>
  updateTimeEntry(id: string, updates: Partial<TimeEntry>, actor?: string): Promise<void>
  deleteTimeEntry(id: string, actor?: string): Promise<void>
  getTimeEntriesForDate(assigneeId: string, date: string): Promise<TimeEntry[]>
  getTimeEntriesForWorkItem(workItemId: string): Promise<TimeEntry[]>
}

export class SupabaseStore implements IDataStore {
  companies: Company[] = []
  people: Person[] = []
  contracts: Contract[] = []
  projects: Project[] = []
  auditLogs: AuditLog[] = []
  timeEntries: TimeEntry[] = []
  settings: Settings = {
    projectTypes: [],
    devModes: [],
    tags: [],
    workHoursPerDay: 8,
    workDaysByMonth: {},
    resourceFilters: { ...DEFAULT_RESOURCE_FILTERS },
  }

  private listeners: Set<Listener> = new Set()
  private client = getBrowserSupabaseClient()
  private channels: ReturnType<typeof this.client.channel>[] = []
  private initialized = false

  constructor() {
    if (typeof window !== "undefined") {
      void this.bootstrap()
    }
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify() {
    this.listeners.forEach((listener) => listener())
  }

  private async bootstrap() {
    if (this.initialized) return
    this.initialized = true
    await Promise.all([
      this.refreshCompanies(),
      this.refreshPeople(),
      this.refreshProjects(),
      this.refreshContracts(),
      this.refreshSettings(),
      this.refreshTimeEntries(),
      this.refreshAuditLogs(),
    ])
    this.setupRealtime()
  }

  private setupRealtime() {
    const tables: Array<{ name: string; refresh: () => Promise<void> }> = [
      { name: "companies", refresh: () => this.refreshCompanies() },
      { name: "people", refresh: () => this.refreshPeople() },
      { name: "projects", refresh: () => this.refreshProjects() },
      { name: "contracts", refresh: () => this.refreshContracts() },
      { name: "work_items", refresh: () => this.refreshProjects() },
      { name: "time_entries", refresh: () => this.refreshTimeEntries() },
      { name: "audit_logs", refresh: () => this.refreshAuditLogs() },
    ]

    this.channels = tables.map(({ name, refresh }) =>
      this.client
        .channel(`store:${name}`)
        .on("postgres_changes", { event: "*", schema: "public", table: name }, () => {
          void refresh()
        })
        .subscribe(),
    )
  }

  private async refreshCompanies() {
    this.companies = await fetchCompanies()
    this.notify()
  }

  private async refreshPeople() {
    this.people = await fetchPeople()
    this.applyWorkItemMetrics()
    this.notify()
  }

  private async refreshProjects() {
    this.projects = await fetchProjects()
    this.applyWorkItemMetrics()
    this.notify()
  }

  private async refreshContracts() {
    this.contracts = await fetchContracts()
    this.notify()
  }

  private async refreshSettings() {
    const next = await fetchSettings()
    if (next) {
      this.settings = next
      this.notify()
    }
  }

  private async refreshTimeEntries() {
    try {
      this.timeEntries = await fetchAllTimeEntries()
    } catch (error) {
      if ((error as { code?: string }).code === "42P01") {
        console.warn("[SupabaseStore] time_entries table missing, continuing without time entries")
        this.timeEntries = []
      } else {
        throw error
      }
    }
    this.applyWorkItemMetrics()
    this.notify()
  }

  private applyWorkItemMetrics() {
    if (!this.settings || !this.projects) return

    const entriesByWorkItem = new Map<string, TimeEntry[]>()
    for (const entry of this.timeEntries) {
      if (!entry.workItemId) continue
      const list = entriesByWorkItem.get(entry.workItemId)
      if (list) {
        list.push(entry)
      } else {
        entriesByWorkItem.set(entry.workItemId, [entry])
      }
    }

    const peopleById = new Map(this.people.map((person) => [person.id, person]))

    const getHourlyRate = (person?: Person): number => {
      if (!person?.annualSalary || !this.settings.workHoursPerDay) return 0
      return person.annualSalary / (12 * 4 * 5 * this.settings.workHoursPerDay)
    }

    const formatDateString = (value?: Date | string): string | null => {
      if (!value) return null
      if (typeof value === "string") return value
      return value.toISOString().split("T")[0]
    }

    const calculateEstimatedHours = (wi: WorkItem): number => {
      const start = formatDateString(wi.start)
      const end = formatDateString(wi.end)
      if (!start || !end) return 0

      const totalWorkdays = getTotalWorkdays(start, end, this.settings)
      const estimatedWorkAmount = wi.workloadPct ?? 100
      const dailyHours = (this.settings.workHoursPerDay * estimatedWorkAmount) / 100
      return totalWorkdays * dailyHours
    }

    const calculateActualHours = (workItemId: string): number => {
      const entries = entriesByWorkItem.get(workItemId) ?? []
      return entries.reduce((sum, entry) => sum + entry.actualHours, 0)
    }

    this.projects = this.projects.map((project) => ({
      ...project,
      workItems: (project.workItems || []).map((wi) => {
        const person = peopleById.get(wi.assigneeId)
        const estimatedHours = calculateEstimatedHours(wi)
        const hourlyRate = getHourlyRate(person)
        const actualHours = calculateActualHours(wi.id)
        const updated = {
          ...wi,
          estimatedHours,
          estimatedCost: estimatedHours * hourlyRate,
          actualHours,
          actualCost: actualHours * hourlyRate,
        }
        console.log("[SupabaseStore] work item metrics updated", {
          workItemId: wi.id,
          estimatedHours,
          estimatedCost: updated.estimatedCost,
          actualHours,
          actualCost: updated.actualCost,
        })
        return updated
      }),
    }))
  }

  private async refreshAuditLogs() {
    const { data, error } = await this.client
      .from("audit_logs")
      .select("*")
      .order("performed_at", { ascending: false })
      .limit(100)

    if (error) {
      console.error("[SupabaseStore] Failed to load audit logs", error)
      return
    }

    this.auditLogs = (data ?? []).map(mapAuditLogRow)
    this.notify()
  }

  async addCompany(company: Company, actor = "system") {
    await createCompany(company)
    await this.refreshCompanies()
  }

  async updateCompany(id: string, updates: Partial<Company>, actor = "system") {
    await updateCompanyRepo(id, updates)
    await this.refreshCompanies()
  }

  async deleteCompany(id: string, actor = "system") {
    await deleteCompanyRepo(id)
    await this.refreshCompanies()
  }

  async addPerson(person: Person, actor = "system") {
    await createPerson(person)
    await this.refreshPeople()
  }

  async updatePerson(id: string, updates: Partial<Person>, actor = "system") {
    await updatePersonRepo(id, updates)
    await this.refreshPeople()
  }

  async deletePerson(id: string, actor = "system") {
    await deletePersonRepo(id)
    await this.refreshPeople()
  }

  async addContract(contract: Contract, actor = "system") {
    await createContract(contract)
    await this.refreshContracts()
  }

  async updateContract(id: string, updates: Partial<Contract>, actor = "system") {
    await updateContractRepo(id, updates)
    await this.refreshContracts()
  }

  async deleteContract(id: string, actor = "system") {
    await deleteContractRepo(id)
    await this.refreshContracts()
  }

  async addProject(project: Project, actor = "system") {
    await createProject(project)
    await this.refreshProjects()
  }

  async updateProject(id: string, updates: Partial<Project>, actor = "system") {
    await updateProjectRepo(id, updates)
    await this.refreshProjects()
  }

  async deleteProject(id: string, actor = "system") {
    await deleteProjectRepo(id)
    await this.refreshProjects()
  }

  async addWorkItem(projectId: string, workItem: Omit<WorkItem, "id"> | WorkItem, actor = "system") {
    const payload = "id" in workItem ? workItem : { ...workItem, id: crypto.randomUUID() }
    await createWorkItemRepo(projectId, { ...payload, projectId })
    await this.refreshProjects()
  }

  async updateWorkItem(projectId: string, workItemId: string, updates: Partial<WorkItem>, actor = "system") {
    await updateWorkItemRepo(workItemId, { ...updates, projectId })
    await this.refreshProjects()
  }

  async deleteWorkItem(projectId: string, workItemId: string, actor = "system") {
    await deleteWorkItemRepo(workItemId)
    await this.refreshProjects()
  }

  async updateSettings(updates: Partial<Settings>, actor = "system") {
    await updateSettingsRow(updates)
    await this.refreshSettings()
  }

  async addTimeEntry(entry: TimeEntry, actor = "system") {
    const created = await createTimeEntry(entry)
    this.timeEntries = [created, ...this.timeEntries.filter((t) => t.id !== created.id)]
    this.notify()
  }

  async updateTimeEntry(id: string, updates: Partial<TimeEntry>, actor = "system") {
    const updated = await updateTimeEntryRepo(id, updates)
    this.timeEntries = this.timeEntries.map((entry) => (entry.id === updated.id ? updated : entry))
    this.notify()
  }

  async deleteTimeEntry(id: string, actor = "system") {
    await deleteTimeEntryRepo(id)
    this.timeEntries = this.timeEntries.filter((entry) => entry.id !== id)
    this.notify()
  }

  async getTimeEntriesForDate(assigneeId: string, date: string) {
    return fetchTimeEntriesByDate(assigneeId, date)
  }

  async getTimeEntriesForWorkItem(workItemId: string) {
    return fetchTimeEntriesByWorkItem(workItemId)
  }
}

let supabaseStoreInstance: SupabaseStore | null = null

export function getSupabaseStore() {
  if (!supabaseStoreInstance && typeof window !== "undefined") {
    supabaseStoreInstance = new SupabaseStore()
  }
  return supabaseStoreInstance
}

type AuditLogRow = Database["public"]["Tables"]["audit_logs"]["Row"]

function parseDiff(diff: AuditLogRow["diff"]) {
  if (!diff || typeof diff !== "object" || Array.isArray(diff)) {
    return []
  }

  return Object.entries(diff as Record<string, { old?: unknown; new?: unknown }>).map(([field, payload]) => ({
    field,
    before: payload?.old ?? null,
    after: payload?.new ?? null,
  }))
}

function fallbackAuditMessage(row: AuditLogRow, parsedDiff: ReturnType<typeof parseDiff>) {
  const entity = `${row.entity_type}[${row.entity_id ?? "n/a"}]`
  if (row.action === "CREATE") return `${entity} created`
  if (row.action === "DELETE") return `${entity} deleted`
  if (parsedDiff.length > 0) {
    return `${entity} updated (${parsedDiff.map((d) => d.field).join(", ")})`
  }
  return `${entity} updated`
}

function mapAuditLogRow(row: AuditLogRow): AuditLog {
  const parsedDiff = parseDiff(row.diff)
  const performedAt = new Date(row.performed_at)
  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    action: row.action,
    actor: row.actor_name ?? row.actor_id ?? "system",
    actorId: row.actor_id,
    at: performedAt,
    performedAt,
    diff: parsedDiff,
    message: row.summary ?? fallbackAuditMessage(row, parsedDiff),
    oldValues: (row.old_values as Record<string, unknown>) ?? null,
    newValues: (row.new_values as Record<string, unknown>) ?? null,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    sessionId: row.session_id,
  }
}
