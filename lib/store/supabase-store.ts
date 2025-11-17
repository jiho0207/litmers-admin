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
import type {
  AuditAction,
  AuditDiff,
  AuditLog,
  Company,
  Contract,
  EntityType,
  Person,
  Project,
  Settings,
  TimeEntry,
} from "@/lib/types"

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
    workDaysThisMonth: [],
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
    this.notify()
  }

  private async refreshProjects() {
    this.projects = await fetchProjects()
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
    this.timeEntries = await fetchAllTimeEntries()
    this.notify()
  }

  private generateAuditMessage(
    entityType: EntityType,
    entityId: string,
    action: AuditAction,
    diff: AuditDiff[],
  ): string {
    if (action === "CREATE") return `${entityType}[${entityId}] created`
    if (action === "DELETE") return `${entityType}[${entityId}] deleted`
    if (diff.length > 0) {
      const changes = diff.map((d) => `${d.field}: ${d.before} → ${d.after}`).join(", ")
      return `${entityType}[${entityId}] updated: ${changes}`
    }
    return `${entityType}[${entityId}] updated`
  }

  private async createAuditLog(
    entityType: EntityType,
    entityId: string,
    action: AuditAction,
    actor: string,
    diff: AuditDiff[] = [],
  ) {
    await this.client.from("audit_logs").insert({
      id: crypto.randomUUID(),
      entity_type: entityType,
      entity_id: entityId,
      action,
      actor,
      at: new Date().toISOString(),
      diff,
      message: this.generateAuditMessage(entityType, entityId, action, diff),
    } satisfies Database["public"]["Tables"]["audit_logs"]["Insert"])
  }

  async addCompany(company: Company, actor = "system") {
    await createCompany(company)
    await this.createAuditLog("Company", company.id, "CREATE", actor)
    await this.refreshCompanies()
  }

  async updateCompany(id: string, updates: Partial<Company>, actor = "system") {
    await updateCompanyRepo(id, updates)
    await this.createAuditLog("Company", id, "UPDATE", actor, [])
    await this.refreshCompanies()
  }

  async deleteCompany(id: string, actor = "system") {
    await deleteCompanyRepo(id)
    await this.createAuditLog("Company", id, "DELETE", actor)
    await this.refreshCompanies()
  }

  async addPerson(person: Person, actor = "system") {
    await createPerson(person)
    await this.createAuditLog("Person", person.id, "CREATE", actor)
    await this.refreshPeople()
  }

  async updatePerson(id: string, updates: Partial<Person>, actor = "system") {
    await updatePersonRepo(id, updates)
    await this.createAuditLog("Person", id, "UPDATE", actor, [])
    await this.refreshPeople()
  }

  async deletePerson(id: string, actor = "system") {
    await deletePersonRepo(id)
    await this.createAuditLog("Person", id, "DELETE", actor)
    await this.refreshPeople()
  }

  async addContract(contract: Contract, actor = "system") {
    await createContract(contract)
    await this.createAuditLog("Contract", contract.id, "CREATE", actor)
    await this.refreshContracts()
  }

  async updateContract(id: string, updates: Partial<Contract>, actor = "system") {
    await updateContractRepo(id, updates)
    await this.createAuditLog("Contract", id, "UPDATE", actor, [])
    await this.refreshContracts()
  }

  async deleteContract(id: string, actor = "system") {
    await deleteContractRepo(id)
    await this.createAuditLog("Contract", id, "DELETE", actor)
    await this.refreshContracts()
  }

  async addProject(project: Project, actor = "system") {
    await createProject(project)
    await this.createAuditLog("Project", project.id, "CREATE", actor)
    await this.refreshProjects()
  }

  async updateProject(id: string, updates: Partial<Project>, actor = "system") {
    await updateProjectRepo(id, updates)
    await this.createAuditLog("Project", id, "UPDATE", actor, [])
    await this.refreshProjects()
  }

  async deleteProject(id: string, actor = "system") {
    await deleteProjectRepo(id)
    await this.createAuditLog("Project", id, "DELETE", actor)
    await this.refreshProjects()
  }

  async addWorkItem(projectId: string, workItem: Omit<WorkItem, "id"> | WorkItem, actor = "system") {
    const payload = "id" in workItem ? workItem : { ...workItem, id: crypto.randomUUID() }
    await createWorkItemRepo(projectId, { ...payload, projectId })
    await this.createAuditLog("WorkItem", payload.id, "CREATE", actor)
    await this.refreshProjects()
  }

  async updateWorkItem(projectId: string, workItemId: string, updates: Partial<WorkItem>, actor = "system") {
    await updateWorkItemRepo(workItemId, { ...updates, projectId })
    await this.createAuditLog("WorkItem", workItemId, "UPDATE", actor, [])
    await this.refreshProjects()
  }

  async deleteWorkItem(projectId: string, workItemId: string, actor = "system") {
    await deleteWorkItemRepo(workItemId)
    await this.createAuditLog("WorkItem", workItemId, "DELETE", actor)
    await this.refreshProjects()
  }

  async updateSettings(updates: Partial<Settings>, actor = "system") {
    await updateSettingsRow(updates)
    await this.createAuditLog("Setting", "global", "UPDATE", actor, [])
    await this.refreshSettings()
  }

  async addTimeEntry(entry: TimeEntry, actor = "system") {
    const created = await createTimeEntry(entry)
    this.timeEntries = [created, ...this.timeEntries.filter((t) => t.id !== created.id)]
    await this.createAuditLog("WorkItem", entry.workItemId, "CREATE", actor)
    this.notify()
  }

  async updateTimeEntry(id: string, updates: Partial<TimeEntry>, actor = "system") {
    const updated = await updateTimeEntryRepo(id, updates)
    this.timeEntries = this.timeEntries.map((entry) => (entry.id === updated.id ? updated : entry))
    await this.createAuditLog("WorkItem", id, "UPDATE", actor, [])
    this.notify()
  }

  async deleteTimeEntry(id: string, actor = "system") {
    await deleteTimeEntryRepo(id)
    this.timeEntries = this.timeEntries.filter((entry) => entry.id !== id)
    await this.createAuditLog("WorkItem", id, "DELETE", actor)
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
