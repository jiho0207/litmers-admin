import { getBrowserSupabaseClient } from "@/lib/supabase/client"

// UUID generation that works in both browser and Node.js
function generateUUID(): string {
  if (typeof window !== "undefined" && window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID()
  }
  // Fallback for Node.js or older browsers
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback implementation
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}
import type { Database, Json } from "@/lib/supabase/types.gen"
import {
  DEFAULT_RESOURCE_FILTERS,
  type Company,
  type Contact,
  type Person,
  type Contract,
  type Project,
  type Milestone,
  type WorkItem,
  type Settings,
  type TimeEntry,
  type WorkItemTemplate,
  type ResourceFilterPreferences,
} from "@/lib/types"

type Supabase = ReturnType<typeof getBrowserSupabaseClient>

const supabase = () => getBrowserSupabaseClient()

type CompanyRow = Database["public"]["Tables"]["companies"]["Row"]
type ContactRow = Database["public"]["Tables"]["company_contacts"]["Row"]
type PersonRow = Database["public"]["Tables"]["people"]["Row"]
type PermissionRow = Database["public"]["Tables"]["person_permissions"]["Row"]
type ContractRow = Database["public"]["Tables"]["contracts"]["Row"]
type MilestoneRow = Database["public"]["Tables"]["milestones"]["Row"]
type ProjectRow = Database["public"]["Tables"]["projects"]["Row"]
type WorkItemRow = Database["public"]["Tables"]["work_items"]["Row"]
type SettingsRow = Database["public"]["Tables"]["settings"]["Row"]
type TimeEntryRow = Database["public"]["Tables"]["time_entries"]["Row"]
type WorkItemTemplateRow = Database["public"]["Tables"]["work_item_templates"]["Row"]

export type WorkItemInsertInput = Omit<WorkItem, "projectId" | "actuals"> & { projectId?: string; id?: string }
export type WorkItemUpdateInput = Partial<Omit<WorkItem, "projectId" | "actuals">> & { projectId?: string }

const WORK_ITEM_STATUSES: WorkItem["status"][] = ["예정됨", "진행중", "완료됨", "지연됨"]
const ACTIVE_ASSIGNMENT_STATUSES: WorkItem["status"][] = ["예정됨", "진행중", "지연됨"]
const RESOURCE_DATE_PRESETS = ["this_week", "next_week", "this_month", "next_month", "custom"] as const
const RESOURCE_STATUS_VALUES = ["overloaded", "optimal", "available", "unassigned"] as const

const toDate = (value: string | null) => (value ? new Date(value) : undefined)
const toDateOnlyString = (value: Date | string) => {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid date provided for work item.")
  }
  return date.toISOString().split("T")[0]
}

function sanitizeResourceFilters(input?: Partial<ResourceFilterPreferences> | null): ResourceFilterPreferences {
  const preset = input?.datePreset && RESOURCE_DATE_PRESETS.includes(input.datePreset) ? input.datePreset : DEFAULT_RESOURCE_FILTERS.datePreset

  const customRange = input?.customRange
    ? {
        from: input.customRange.from ?? null,
        to: input.customRange.to ?? null,
      }
    : undefined

  const roleValues: Person["role"][] = ["PM", "Designer", "Dev", "No-code", "QA", "Sales"]
  const roles = Array.isArray(input?.roles)
    ? (input.roles.filter((role): role is Person["role"] => typeof role === "string" && roleValues.includes(role as Person["role"])) as Person["role"][])
    : []
  const contractTypes = Array.isArray(input?.contractTypes)
    ? (input.contractTypes.filter((type): type is Contract["contractType"] =>
        typeof type === "string" && ["정규직", "계약직", "프리랜서"].includes(type),
      ) as Contract["contractType"][])
    : []
  const statuses = Array.isArray(input?.statuses)
    ? (input.statuses.filter(
        (status): status is ResourceFilterPreferences["statuses"][number] =>
          typeof status === "string" && RESOURCE_STATUS_VALUES.includes(status as ResourceFilterPreferences["statuses"][number]),
      ) as ResourceFilterPreferences["statuses"])
    : []

  const search = typeof input?.search === "string" ? input.search : ""

  return {
    datePreset: preset,
    customRange,
    roles,
    contractTypes,
    statuses,
    search,
  }
}

const assertWorkItemWindow = (start: Date, end: Date) => {
  if (start > end) {
    throw new Error("Work item start date must be before or equal to end date.")
  }
}

const assertWorkloadPct = (workload: number) => {
  if (Number.isNaN(workload) || workload < 0 || workload > 100) {
    throw new Error("Work item workload percentage must be between 0 and 100.")
  }
}

const normalizeWorkItemStatus = (status?: WorkItem["status"]) => {
  if (!status) return "예정됨"
  if (!WORK_ITEM_STATUSES.includes(status)) {
    throw new Error(`Invalid work item status: ${status}`)
  }
  return status
}

const assertWorkloadAvailability = async (
  client: Supabase,
  assigneeId: string,
  startDate: string,
  endDate: string,
  workloadPct: number,
  options: { excludeId?: string } = {},
) => {
  console.log("[assertWorkloadAvailability] Checking workload:", {
    assigneeId,
    startDate,
    endDate,
    workloadPct,
    excludeId: options.excludeId,
  })
  
  // Fetch all work items for the assignee and filter in memory to avoid issues with Korean characters in Supabase queries
  let query = client
    .from("work_items")
    .select("id, workload_pct, start_date, end_date, status")
    .eq("assignee_id", assigneeId)

  if (options.excludeId) {
    query = query.neq("id", options.excludeId)
  }

  const { data, error } = await query
  if (error) {
    console.error("[assertWorkloadAvailability] Query error:", error)
    throw error
  }

  console.log("[assertWorkloadAvailability] Fetched work items:", data?.length ?? 0)

  // Filter in memory for date range overlap and active status
  const overlappingItems = (data ?? []).filter((row) => {
    if (!row.start_date || !row.end_date) return false
    // Check if date ranges overlap: start_date <= endDate AND end_date >= startDate
    const overlaps = row.start_date <= endDate && row.end_date >= startDate
    if (!overlaps) return false
    // Check if status is active
    const isActive = ACTIVE_ASSIGNMENT_STATUSES.includes(row.status as WorkItem["status"])
    return isActive
  })

  console.log("[assertWorkloadAvailability] Overlapping items:", overlappingItems.length)

  const totalPct = overlappingItems.reduce((sum, row) => sum + (row.workload_pct ?? 0), 0)
  console.log("[assertWorkloadAvailability] Total workload:", totalPct, "+", workloadPct, "=", totalPct + workloadPct)
  
  if (totalPct + workloadPct > 100) {
    const errorMessage = `Workload for assignee ${assigneeId} exceeds 100% during this period (projected ${(totalPct + workloadPct).toFixed(
      1,
    )}%).`
    console.error("[assertWorkloadAvailability] Workload exceeded:", errorMessage)
    throw new Error(errorMessage)
  }
  
  console.log("[assertWorkloadAvailability] Workload check passed")
}

const buildWorkItemInsertPayload = (projectId: string, workItem: WorkItemInsertInput) => {
  if (!workItem.assigneeId) {
    throw new Error("Work item must have an assignee.")
  }
  if (!workItem.title) {
    throw new Error("Work item must have a title.")
  }
  const startDate = toDateOnlyString(workItem.start)
  const endDate = toDateOnlyString(workItem.end)
  assertWorkItemWindow(new Date(startDate), new Date(endDate))
  assertWorkloadPct(workItem.workloadPct)

  return {
    id: workItem.id ?? generateUUID(),
    project_id: projectId,
    assignee_id: workItem.assigneeId,
    role: workItem.role as WorkItemRow["role"],
    title: workItem.title,
    memo: workItem.memo ?? null,
    start_date: startDate,
    end_date: endDate,
    workload_pct: workItem.workloadPct,
    estimated_cost: workItem.estimatedCost ?? 0,
    estimated_work_amount: workItem.estimatedWorkAmount ?? 0,
    estimated_work_hours: workItem.estimatedWorkHours ?? 0,
    status: normalizeWorkItemStatus(workItem.status) as WorkItemRow["status"],
  }
}

const buildWorkItemUpdatePayload = (updates: WorkItemUpdateInput, existing: WorkItemRow) => {
  const payload: Database["public"]["Tables"]["work_items"]["Update"] = {}
  if (updates.assigneeId !== undefined) payload.assignee_id = updates.assigneeId
  if (updates.role !== undefined) payload.role = updates.role as WorkItemRow["role"]
  if (updates.title !== undefined) payload.title = updates.title
  if (updates.memo !== undefined) payload.memo = updates.memo ?? null
  if (updates.projectId !== undefined) payload.project_id = updates.projectId

  const currentStart = existing.start_date ? new Date(existing.start_date) : undefined
  const currentEnd = existing.end_date ? new Date(existing.end_date) : undefined
  const nextStart = updates.start !== undefined ? new Date(toDateOnlyString(updates.start)) : currentStart
  const nextEnd = updates.end !== undefined ? new Date(toDateOnlyString(updates.end)) : currentEnd

  if (nextStart && nextEnd) {
    assertWorkItemWindow(nextStart, nextEnd)
  }

  if (updates.start !== undefined) {
    payload.start_date = toDateOnlyString(updates.start)
  }
  if (updates.end !== undefined) {
    payload.end_date = toDateOnlyString(updates.end)
  }
  if (updates.workloadPct !== undefined) {
    assertWorkloadPct(updates.workloadPct)
    payload.workload_pct = updates.workloadPct
  }
  if (updates.estimatedCost !== undefined) {
    payload.estimated_cost = updates.estimatedCost ?? 0
  }
  if (updates.estimatedWorkAmount !== undefined) {
    payload.estimated_work_amount = updates.estimatedWorkAmount ?? 0
  }
  if (updates.estimatedWorkHours !== undefined) {
    payload.estimated_work_hours = updates.estimatedWorkHours ?? 0
  }
  if (updates.actualHours !== undefined) {
    payload.actual_hours = updates.actualHours ?? 0
  }
  if (updates.actualCost !== undefined) {
    payload.actual_cost = updates.actualCost ?? 0
  }
  if (updates.status !== undefined) {
    payload.status = normalizeWorkItemStatus(updates.status) as WorkItemRow["status"]
  }

  return payload
}

const mapContact = (row: ContactRow): Contact => ({
  id: row.id,
  name: row.name,
  phone: row.phone ?? undefined,
  email: row.email ?? undefined,
  role: row.role ?? undefined,
  notes: row.notes ?? undefined,
  isPrimary: row.is_primary,
})

const mapCompany = (row: CompanyRow & { company_contacts?: ContactRow[] }): Company => ({
  id: row.id,
  name: row.name,
  businessRegistrationNumber: row.business_registration_number ?? undefined,
  address: row.address ?? undefined,
  website: row.website ?? undefined,
  notes: row.notes ?? undefined,
  contacts: (row.company_contacts ?? []).map(mapContact),
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
})

const mapPermissions = (row?: PermissionRow | null): Person["permissions"] | undefined =>
  row
    ? {
        viewAllPersonalWork: row.personal_work_access,
        accessProjectManagement: row.project_menu_access,
        viewProjectCosts: row.project_cost_access,
        accessCompanyManagement: row.client_menu_access,
        accessPeopleManagement: row.workforce_menu_access,
        accessAdminDashboard: row.manager_dashboard_access,
        accessSettings: row.settings_menu_access,
      }
    : undefined

const mapPerson = (row: PersonRow & { person_permissions?: PermissionRow | null }): Person => ({
  id: row.id,
  name: row.name,
  role: row.role as Person["role"],
  contractType: row.contract_type as Person["contractType"],
  annualSalary: row.annual_salary ?? undefined,
  skillStacks: row.skill_stacks ?? [],
  active: row.active,
  permissions: mapPermissions(row.person_permissions ?? undefined),
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
})

const mapMilestone = (row: MilestoneRow): Milestone => ({
  id: row.id,
  contractId: row.contract_id, // Map contract_id from DB to contractId
  kind: row.kind as Milestone["kind"],
  dueDate: toDate(row.due_date),
  amount: row.amount,
  paid: row.paid,
  paidDate: toDate(row.paid_date),
  memo: row.memo ?? undefined,
})

const mapWorkItem = (row: WorkItemRow): WorkItem => ({
  id: row.id,
  projectId: row.project_id,
  assigneeId: row.assignee_id,
  role: row.role as WorkItem["role"],
  title: row.title,
  memo: row.memo ?? undefined,
  start: row.start_date ? new Date(row.start_date) : new Date(),
  end: row.end_date ? new Date(row.end_date) : new Date(),
  workloadPct: row.workload_pct ?? 0,
  estimatedWorkAmount: row.estimated_work_amount ?? undefined,
  estimatedWorkHours: row.estimated_work_hours ?? undefined,
  estimatedCost: row.estimated_cost ?? undefined,
  actualHours: row.actual_hours ?? undefined,
  actualCost: row.actual_cost ?? undefined,
  status: (row.status as WorkItem["status"]) ?? "예정됨",
})

const mapProject = (
  row: ProjectRow & { milestones?: MilestoneRow[]; work_items?: WorkItemRow[]; contracts?: ContractRow[] },
): Project => {
  // Get the first contract for basic project metadata (company, sales, PM)
  const primaryContract = row.contracts?.[0]
  const contractIds = (row.contract_ids as string[]) ?? []

  return {
    id: row.id,
    contractIds,
    name: row.name,
    status: row.status as Project["status"],
    // Project information (lightweight) - use first contract for company/sales/PM
    salesOwnerId: primaryContract?.sales_owner_id ?? "",
    pmOwnerId: primaryContract?.pm_owner_id ?? undefined,
    companyId: primaryContract?.company_id ?? "",
    projectTypes: primaryContract?.project_types ?? [], // Project types from first contract
    notes: undefined, // Notes moved to Contract
    workItems: (row.work_items ?? []).map(mapWorkItem),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

const mapContract = (row: ContractRow & { milestones?: MilestoneRow[] }): Contract => ({
  id: row.id,
  projectId: row.project_id ?? "", // project_id can be null, but Contract type requires string
  projectName: row.project_name,
  companyId: row.company_id,
  salesOwnerId: row.sales_owner_id,
  pmOwnerId: row.pm_owner_id ?? undefined,
  contractType: row.contract_type as Contract["contractType"],
  projectTypes: row.project_types ?? [],
  devModes: row.dev_modes ?? [],
  amount: row.amount,
  depositDate: toDate(row.deposit_date),
  startDate: toDate(row.start_date),
  expectedEndDate: toDate(row.expected_end_date),
  actualEndDate: toDate(row.actual_end_date),
  status: row.status ?? undefined,
  notes: row.notes ?? undefined,
  // File uploads
  srsFileUrl: row.srs_file_url ?? undefined,
  estimateFileUrl: row.estimate_file_url ?? undefined,
  serviceContractFileUrl: row.service_contract_file_url ?? undefined,
  milestones: (row.milestones ?? []).map(mapMilestone),
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
})

const mapTimeEntry = (row: TimeEntryRow): TimeEntry => ({
  id: row.id,
  workItemId: row.work_item_id ?? undefined,
  projectId: row.project_id,
  assigneeId: row.assignee_id,
  date: row.date,
  expectedHours: row.expected_hours ? Number(row.expected_hours) : 0,
  actualHours: Number(row.actual_hours),
  isModified: row.is_modified,
  notes: row.notes ?? undefined,
  status: row.status ?? undefined,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
})

const mapWorkItemTemplate = (row: WorkItemTemplateRow): WorkItemTemplate => ({
  id: row.id,
  name: row.name,
  projectTypes: row.project_types ?? [],
  items: (row.items as unknown as WorkItemTemplate["items"]) ?? [],
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
})

export async function fetchCompanies() {
  const client = supabase()
  const { data, error } = await client.from("companies").select("*, company_contacts(*)").order("created_at", {
    ascending: false,
  })
  if (error) throw error
  return (data ?? []).map(mapCompany)
}

export async function createCompany(company: Company) {
  const client = supabase()
  const { contacts, ...rest } = company
  const { error } = await client.from("companies").insert({
    id: rest.id,
    name: rest.name,
    business_registration_number: rest.businessRegistrationNumber ?? null,
    address: rest.address ?? null,
    website: rest.website ?? null,
    notes: rest.notes ?? null,
  })
  if (error) throw error

  if (contacts.length) {
    const { error: contactError } = await client.from("company_contacts").insert(
      contacts.map((contact) => ({
        id: contact.id,
        company_id: rest.id,
        name: contact.name,
        phone: contact.phone ?? null,
        email: contact.email ?? null,
        role: contact.role ?? null,
        notes: contact.notes ?? null,
        is_primary: contact.isPrimary,
      })),
    )
    if (contactError) throw contactError
  }
  const { data: inserted, error: fetchError } = await client
    .from("companies")
    .select("*, company_contacts(*)")
    .eq("id", rest.id)
    .single()
  if (fetchError) throw fetchError
  return mapCompany(inserted)
}

export async function updateCompany(companyId: string, updates: Partial<Company>) {
  const client = supabase()
  const { contacts, ...rest } = updates
  if (Object.keys(rest).length > 0) {
    const { error } = await client
      .from("companies")
      .update({
        name: rest.name,
        business_registration_number: rest.businessRegistrationNumber ?? null,
        address: rest.address ?? null,
        website: rest.website ?? null,
        notes: rest.notes ?? null,
      })
      .eq("id", companyId)
    if (error) throw error
  }

  if (contacts) {
    await client.from("company_contacts").delete().eq("company_id", companyId)
    if (contacts.length) {
      const { error: contactError } = await client.from("company_contacts").insert(
        contacts.map((contact) => ({
          id: contact.id,
          company_id: companyId,
          name: contact.name,
          phone: contact.phone ?? null,
          email: contact.email ?? null,
          role: contact.role ?? null,
          notes: contact.notes ?? null,
          is_primary: contact.isPrimary,
        })),
      )
      if (contactError) throw contactError
    }
  }
  const { data: updated, error: fetchError } = await client
    .from("companies")
    .select("*, company_contacts(*)")
    .eq("id", companyId)
    .single()
  if (fetchError) throw fetchError
  return mapCompany(updated)
}

export async function deleteCompany(companyId: string) {
  const client = supabase()
  await client.from("company_contacts").delete().eq("company_id", companyId)
  const { error } = await client.from("companies").delete().eq("id", companyId)
  if (error) throw error
}

export async function fetchPeople() {
  const client = supabase()
  const { data, error } = await client
    .from("people")
    .select("*, person_permissions(*)")
    .order("created_at", { ascending: false })
  if (error) throw error
  return (data ?? []).map(mapPerson)
}

const serializePermissions = (permissions: Person["permissions"]) => ({
  personal_work_access: permissions?.viewAllPersonalWork ?? false,
  project_menu_access: permissions?.accessProjectManagement ?? false,
  project_cost_access: permissions?.viewProjectCosts ?? false,
  client_menu_access: permissions?.accessCompanyManagement ?? false,
  workforce_menu_access: permissions?.accessPeopleManagement ?? false,
  manager_dashboard_access: permissions?.accessAdminDashboard ?? false,
  settings_menu_access: permissions?.accessSettings ?? false,
})

export async function createPerson(person: Person) {
  const client = supabase()
  const { permissions, ...rest } = person
  const { error } = await client.from("people").insert({
    id: rest.id,
    name: rest.name,
    role: rest.role,
    contract_type: rest.contractType,
    annual_salary: rest.annualSalary ?? null,
    skill_stacks: rest.skillStacks ?? [],
    active: rest.active,
  })
  if (error) throw error

  const { error: permissionsError } = await client.from("person_permissions").insert({
    id: `${rest.id}-perm`,
    person_id: rest.id,
    ...serializePermissions(permissions),
  })
  if (permissionsError) throw permissionsError
  return person
}

export async function updatePerson(personId: string, updates: Partial<Person>) {
  const client = supabase()
  const { permissions, ...rest } = updates
  if (Object.keys(rest).length > 0) {
    const { error } = await client
      .from("people")
      .update({
        name: rest.name,
        role: rest.role,
        contract_type: rest.contractType,
        annual_salary: rest.annualSalary ?? null,
        skill_stacks: rest.skillStacks,
        active: rest.active,
      })
      .eq("id", personId)
    if (error) throw error
  }
  if (permissions) {
    const { error } = await client
      .from("person_permissions")
      .update(serializePermissions(permissions))
      .eq("person_id", personId)
    if (error) throw error
  }
}

export async function deletePerson(personId: string) {
  const client = supabase()
  await client.from("person_permissions").delete().eq("person_id", personId)
  const { error } = await client.from("people").delete().eq("id", personId)
  if (error) throw error
}

export async function fetchProjects() {
  console.log("🔍 [fetchProjects] Starting project fetch...")
  
  const client = supabase()
  
  // Check auth session
  try {
    const { data: { session }, error: sessionError } = await client.auth.getSession()
    console.log("🔍 [fetchProjects] Auth Session Check:", {
      hasSession: !!session,
      userId: session?.user?.id || null,
      userEmail: session?.user?.email || null,
      sessionError: sessionError ? {
        message: sessionError.message,
        status: sessionError.status,
      } : null,
    })
    
    if (sessionError) {
      console.error("❌ [fetchProjects] Session error:", sessionError)
    }
  } catch (sessionCheckError) {
    console.error("❌ [fetchProjects] Failed to check session:", sessionCheckError)
  }
  
  console.log("🔍 [fetchProjects] Querying projects table...")
  const { data: projectRows, error } = await client.from("projects").select("*").order("created_at", { ascending: false })
  
  console.log("🔍 [fetchProjects] Projects query result:", {
    rowCount: projectRows?.length || 0,
    error: error ? {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
      isRLSError: error.code === "42501" || error.message?.includes("RLS") || error.message?.includes("row-level security"),
    } : null,
  })
  
  if (error) {
    console.error("❌ [fetchProjects] Projects query failed:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
      isRLSError: error.code === "42501" || error.message?.includes("RLS") || error.message?.includes("row-level security"),
    })
    throw error
  }

  const projects = projectRows ?? []
  if (!projects.length) {
    console.log("⚠️ [fetchProjects] No projects found in database")
    return []
  }

  console.log("✅ [fetchProjects] Found projects:", projects.length)
  const projectIds = projects.map((project) => project.id)
  
  // Get all contract IDs from all projects
  const allContractIds = projects.flatMap((project) => (project.contract_ids as string[]) ?? [])
  console.log("🔍 [fetchProjects] Fetching related data:", {
    projectIds: projectIds.length,
    contractIds: allContractIds.length,
  })

  // Fetch contracts, milestones, and work items
  console.log("🔍 [fetchProjects] Starting parallel queries for contracts, milestones, work_items...")
  const [
    { data: contractRows, error: contractError },
    { data: milestoneRows, error: milestoneError },
    { data: workItemRows, error: workItemError },
  ] = await Promise.all([
    // Fetch contracts for all projects
    allContractIds.length > 0
      ? client.from("contracts").select("*").in("id", allContractIds)
      : Promise.resolve({ data: [], error: null }),
    // Changed: milestones now reference contract_id, not project_id
    allContractIds.length > 0
      ? client.from("milestones").select("*").in("contract_id", allContractIds)
      : Promise.resolve({ data: [], error: null }),
    client.from("work_items").select("*").in("project_id", projectIds),
  ])

  console.log("🔍 [fetchProjects] Related data query results:", {
    contracts: {
      count: contractRows?.length || 0,
      error: contractError ? {
        code: contractError.code,
        message: contractError.message,
        isRLSError: contractError.code === "42501" || contractError.message?.includes("RLS"),
      } : null,
    },
    milestones: {
      count: milestoneRows?.length || 0,
      error: milestoneError ? {
        code: milestoneError.code,
        message: milestoneError.message,
        isRLSError: milestoneError.code === "42501" || milestoneError.message?.includes("RLS"),
      } : null,
    },
    workItems: {
      count: workItemRows?.length || 0,
      error: workItemError ? {
        code: workItemError.code,
        message: workItemError.message,
        isRLSError: workItemError.code === "42501" || workItemError.message?.includes("RLS"),
      } : null,
    },
  })

  if (contractError) {
    console.error("❌ [fetchProjects] Contracts query failed:", contractError)
    throw contractError
  }
  if (milestoneError) {
    console.error("❌ [fetchProjects] Milestones query failed:", milestoneError)
    throw milestoneError
  }
  if (workItemError) {
    console.error("❌ [fetchProjects] Work items query failed:", workItemError)
    throw workItemError
  }

  // Group contracts by project (via contract_ids)
  const contractsByProject = new Map<string, ContractRow[]>()
  projects.forEach((project) => {
    const contractIds = (project.contract_ids as string[]) ?? []
    const projectContracts = (contractRows ?? []).filter((c) => contractIds.includes(c.id))
    if (projectContracts.length > 0) {
      contractsByProject.set(project.id, projectContracts)
    }
  })

  // Group milestones by contract_id
  const milestonesByContract = new Map<string, MilestoneRow[]>()
  ;(milestoneRows ?? []).forEach((milestone) => {
    const contractId = milestone.contract_id
    if (!milestonesByContract.has(contractId)) {
      milestonesByContract.set(contractId, [])
    }
    milestonesByContract.get(contractId)!.push(milestone)
  })

  const workItemsByProject = new Map<string, WorkItemRow[]>()
  ;(workItemRows ?? []).forEach((item) => {
    if (!workItemsByProject.has(item.project_id)) {
      workItemsByProject.set(item.project_id, [])
    }
    workItemsByProject.get(item.project_id)!.push(item)
  })

  const mappedProjects = projects.map((project) => {
    // Collect all milestones from all contracts associated with this project
    const projectContractIds = (project.contract_ids as string[]) ?? []
    const projectMilestones = projectContractIds.flatMap((contractId) => milestonesByContract.get(contractId) ?? [])
    
    return mapProject({
      ...project,
      contracts: contractsByProject.get(project.id) ?? [],
      milestones: projectMilestones,
      work_items: workItemsByProject.get(project.id) ?? [],
    })
  })
  
  console.log("✅ [fetchProjects] Successfully mapped projects:", {
    total: mappedProjects.length,
    withContracts: mappedProjects.filter(p => (contractsByProject.get(p.id)?.length || 0) > 0).length,
    withWorkItems: mappedProjects.filter(p => (workItemsByProject.get(p.id)?.length || 0) > 0).length,
  })
  
  return mappedProjects
}

async function fetchProjectById(client: Supabase, projectId: string) {
  const { data, error } = await client
    .from("projects")
    .select("*, work_items(*)")
    .eq("id", projectId)
    .single()
  if (error) throw error
  
  // Fetch contracts and milestones via contract_ids
  const contractIds = (data.contract_ids as string[]) ?? []
  let contracts: ContractRow[] = []
  let milestones: MilestoneRow[] = []
  
  if (contractIds.length > 0) {
    const [{ data: contractRows, error: contractError }, { data: milestoneRows, error: milestoneError }] = await Promise.all([
      client.from("contracts").select("*").in("id", contractIds),
      client.from("milestones").select("*").in("contract_id", contractIds),
    ])
    if (contractError) throw contractError
    if (milestoneError) throw milestoneError
    contracts = contractRows ?? []
    milestones = milestoneRows ?? []
  }
  
  return mapProject({
    ...data,
    contracts,
    milestones,
    work_items: data.work_items ?? [],
  })
}

export async function createProject(project: Project) {
  const client = supabase()
  const { workItems, ...rest } = project
  const { error } = await client.from("projects").insert({
    id: rest.id,
    name: rest.name,
    status: rest.status,
    contract_ids: rest.contractIds ?? [], // Changed from contract_id to contract_ids array
    // Note: Other fields (company_id, sales_owner_id, etc.) are now in contracts table
  })
  if (error) throw error

  // Note: milestones are now associated with contracts, not projects directly
  // They will be created when contracts are created

  if (workItems.length) {
    await client.from("work_items").insert(
      workItems.map((item) => buildWorkItemInsertPayload(rest.id, item)),
    )
  }

  return fetchProjectById(client, rest.id)
}

export async function updateProject(projectId: string, updates: Partial<Project>) {
  const client = supabase()
  const { workItems, milestones, createdAt, updatedAt, ...rest } = updates
  
  // Build update payload with only provided fields, filtering out undefined
  const projectUpdates: Record<string, unknown> = {}
  
  if (rest.name !== undefined) projectUpdates.name = rest.name
  if (rest.status !== undefined) projectUpdates.status = rest.status
  if (rest.contractIds !== undefined) projectUpdates.contract_ids = rest.contractIds
  if (rest.companyId !== undefined) projectUpdates.company_id = rest.companyId
  if (rest.pmOwnerId !== undefined) projectUpdates.pm_owner_id = rest.pmOwnerId
  if (rest.notes !== undefined) projectUpdates.notes = rest.notes
  
  // Always update updated_at timestamp
  projectUpdates.updated_at = new Date().toISOString()

  // Only update if there are fields to update (excluding updated_at)
  if (Object.keys(projectUpdates).length > 1) {
    const { error } = await client.from("projects").update(projectUpdates).eq("id", projectId)
    if (error) throw error
  }

  // Handle work items if provided
  if (workItems) {
    await client.from("work_items").delete().eq("project_id", projectId)
    if (workItems.length) {
      await client.from("work_items").insert(
        workItems.map((item) => buildWorkItemInsertPayload(projectId, item)),
      )
    }
  }

  return fetchProjectById(client, projectId)
}

export async function deleteProject(projectId: string) {
  const client = supabase()
  // Get contract IDs before deleting project
  const { data: project } = await client.from("projects").select("contract_ids").eq("id", projectId).single()
  const contractIds = (project?.contract_ids as string[]) ?? []
  
  // Delete milestones via contract_ids (milestones reference contracts, not projects)
  if (contractIds.length > 0) {
    await client.from("milestones").delete().in("contract_id", contractIds)
  }
  
  await client.from("work_items").delete().eq("project_id", projectId)
  const { error } = await client.from("projects").delete().eq("id", projectId)
  if (error) throw error
}

export async function fetchWorkItemsByProject(projectId: string) {
  const client = supabase()
  const { data, error } = await client
    .from("work_items")
    .select("*")
    .eq("project_id", projectId)
    .order("start_date", { ascending: true })
  if (error) throw error
  return (data ?? []).map(mapWorkItem)
}

export async function fetchWorkItemsByAssignee(assigneeId: string) {
  const client = supabase()
  const { data, error } = await client
    .from("work_items")
    .select("*")
    .eq("assignee_id", assigneeId)
    .order("start_date", { ascending: true })
  if (error) throw error
  return (data ?? []).map(mapWorkItem)
}

export async function fetchWorkItemById(workItemId: string) {
  const client = supabase()
  const { data, error } = await client.from("work_items").select("*").eq("id", workItemId).single()
  if (error) throw error
  return mapWorkItem(data)
}

export async function createWorkItem(projectId: string, workItem: WorkItemInsertInput) {
  const client = supabase()
  const resolvedProjectId = workItem.projectId ?? projectId
  if (!resolvedProjectId) {
    throw new Error("Project ID is required to create a work item.")
  }
  try {
    const payload = buildWorkItemInsertPayload(resolvedProjectId, workItem)
    console.log("[createWorkItem] Payload:", JSON.stringify(payload, null, 2))
    
    if (
      payload.start_date &&
      payload.end_date &&
      ACTIVE_ASSIGNMENT_STATUSES.includes(payload.status as WorkItem["status"])
    ) {
      console.log("[createWorkItem] Checking workload availability...")
      await assertWorkloadAvailability(client, payload.assignee_id, payload.start_date, payload.end_date, payload.workload_pct)
      console.log("[createWorkItem] Workload check passed")
    }
    
    console.log("[createWorkItem] Inserting work item...")
    const { data, error } = await client.from("work_items").insert(payload).select("*").single()
    if (error) {
      console.error("[createWorkItem] Supabase error:", error)
      throw error
    }
    console.log("[createWorkItem] Work item created successfully:", data?.id)
    return mapWorkItem(data)
  } catch (error) {
    console.error("[createWorkItem] Error:", error)
    if (error instanceof Error) {
      console.error("[createWorkItem] Error message:", error.message)
      console.error("[createWorkItem] Error stack:", error.stack)
    }
    throw error
  }
}

export async function updateWorkItem(workItemId: string, updates: WorkItemUpdateInput) {
  const client = supabase()
  const { data: existing, error: existingError } = await client.from("work_items").select("*").eq("id", workItemId).single()
  if (existingError) throw existingError
  const payload = buildWorkItemUpdatePayload(updates, existing)
  if (Object.keys(payload).length === 0) {
    return mapWorkItem(existing)
  }
  const finalAssigneeId = updates.assigneeId ?? existing.assignee_id
  const finalStart = updates.start !== undefined ? toDateOnlyString(updates.start) : existing.start_date
  const finalEnd = updates.end !== undefined ? toDateOnlyString(updates.end) : existing.end_date
  const finalWorkload = updates.workloadPct ?? existing.workload_pct ?? 0
  const finalStatus = normalizeWorkItemStatus(
    updates.status ?? ((existing.status as WorkItem["status"]) ?? "예정됨"),
  )
  if (
    finalAssigneeId &&
    finalStart &&
    finalEnd &&
    ACTIVE_ASSIGNMENT_STATUSES.includes(finalStatus)
  ) {
    await assertWorkloadAvailability(client, finalAssigneeId, finalStart, finalEnd, finalWorkload, { excludeId: workItemId })
  }
  const { data, error } = await client.from("work_items").update(payload).eq("id", workItemId).select("*").single()
  if (error) throw error
  return mapWorkItem(data)
}

export async function deleteWorkItem(workItemId: string) {
  const client = supabase()
  const { error } = await client.from("work_items").delete().eq("id", workItemId)
  if (error) throw error
}

export async function fetchContracts() {
  const client = supabase()
  const { data, error } = await client
    .from("contracts")
    .select("*, milestones(*)")
    .order("created_at", { ascending: false })
  if (error) throw error
  return (data ?? []).map(mapContract)
}

export async function createContract(contract: Contract) {
  const client = supabase()
  const { milestones, ...rest } = contract
  const { error } = await client.from("contracts").insert({
    id: rest.id,
    project_id: rest.projectId,
    project_name: rest.projectName,
    company_id: rest.companyId,
    sales_owner_id: rest.salesOwnerId,
    pm_owner_id: rest.pmOwnerId ?? null,
    contract_type: rest.contractType,
    project_types: rest.projectTypes,
    dev_modes: rest.devModes,
    amount: rest.amount,
    deposit_date: rest.depositDate ? rest.depositDate.toISOString().split("T")[0] : null,
    start_date: rest.startDate ? rest.startDate.toISOString().split("T")[0] : null,
    expected_end_date: rest.expectedEndDate ? rest.expectedEndDate.toISOString().split("T")[0] : null,
    actual_end_date: rest.actualEndDate ? rest.actualEndDate.toISOString().split("T")[0] : null,
    status: rest.status ?? null,
    notes: rest.notes ?? null,
    srs_file_url: rest.srsFileUrl ?? null,
    estimate_file_url: rest.estimateFileUrl ?? null,
    service_contract_file_url: rest.serviceContractFileUrl ?? null,
  })
  if (error) throw error

  if (milestones && milestones.length > 0) {
    const now = new Date().toISOString()
    const { error: milestoneError } = await client.from("milestones").insert(
      milestones.map((milestone) => ({
        id: milestone.id || generateUUID(),
        contract_id: rest.id, // Changed from project_id to contract_id (milestones reference contracts)
        kind: milestone.kind as "선금" | "중도금" | "잔금", // Cast to enum type
        due_date: milestone.dueDate ? milestone.dueDate.toISOString().split("T")[0] : new Date().toISOString().split("T")[0], // Required field, use today if not provided
        amount: milestone.amount,
        paid: milestone.paid ?? false,
        paid_date: milestone.paidDate ? milestone.paidDate.toISOString().split("T")[0] : null,
        memo: milestone.memo ?? null,
        created_at: now,
        updated_at: now,
      })),
    )
    if (milestoneError) throw milestoneError
  }

  // Update project's contract_ids array to include this new contract
  if (rest.projectId) {
    const { data: project } = await client.from("projects").select("contract_ids").eq("id", rest.projectId).single()
    if (project) {
      const contractIds = (project.contract_ids as string[]) ?? []
      if (!contractIds.includes(rest.id)) {
        await client
          .from("projects")
          .update({ contract_ids: [...contractIds, rest.id] })
          .eq("id", rest.projectId)
      }
    }
  }
}

export async function updateContract(contractId: string, updates: Partial<Contract>) {
  const client = supabase()
  const { milestones, ...rest } = updates
  
  // Build update object only with defined values (exclude undefined)
  const contractUpdate: Record<string, unknown> = {}
  if (rest.projectId !== undefined) contractUpdate.project_id = rest.projectId
  if (rest.projectName !== undefined) contractUpdate.project_name = rest.projectName
  if (rest.companyId !== undefined) contractUpdate.company_id = rest.companyId
  if (rest.salesOwnerId !== undefined) contractUpdate.sales_owner_id = rest.salesOwnerId
  if (rest.pmOwnerId !== undefined) contractUpdate.pm_owner_id = rest.pmOwnerId ?? null
  if (rest.contractType !== undefined) contractUpdate.contract_type = rest.contractType
  if (rest.projectTypes !== undefined) contractUpdate.project_types = rest.projectTypes
  if (rest.devModes !== undefined) contractUpdate.dev_modes = rest.devModes
  if (rest.amount !== undefined) contractUpdate.amount = rest.amount
  if (rest.depositDate !== undefined) contractUpdate.deposit_date = rest.depositDate ? rest.depositDate.toISOString().split("T")[0] : null
  if (rest.startDate !== undefined) contractUpdate.start_date = rest.startDate ? rest.startDate.toISOString().split("T")[0] : null
  if (rest.expectedEndDate !== undefined) contractUpdate.expected_end_date = rest.expectedEndDate ? rest.expectedEndDate.toISOString().split("T")[0] : null
  if (rest.actualEndDate !== undefined) contractUpdate.actual_end_date = rest.actualEndDate ? rest.actualEndDate.toISOString().split("T")[0] : null
  if (rest.status !== undefined) contractUpdate.status = rest.status ?? null
  if (rest.notes !== undefined) contractUpdate.notes = rest.notes ?? null
  if (rest.srsFileUrl !== undefined) contractUpdate.srs_file_url = rest.srsFileUrl ?? null
  if (rest.estimateFileUrl !== undefined) contractUpdate.estimate_file_url = rest.estimateFileUrl ?? null
  if (rest.serviceContractFileUrl !== undefined) contractUpdate.service_contract_file_url = rest.serviceContractFileUrl ?? null

  if (Object.keys(contractUpdate).length > 0) {
    const { error } = await client
      .from("contracts")
      .update(contractUpdate)
      .eq("id", contractId)
    if (error) throw error
  }

  if (milestones !== undefined) {
    // Delete existing milestones for this contract
    const { error: deleteError } = await client.from("milestones").delete().eq("contract_id", contractId)
    if (deleteError) throw deleteError
    
    // Insert new milestones if any
    if (milestones.length > 0) {
      const now = new Date().toISOString()
      const { error: milestoneError } = await client.from("milestones").insert(
        milestones.map((milestone) => ({
          id: milestone.id || generateUUID(),
          contract_id: contractId, // Changed from project_id to contract_id
          kind: milestone.kind as "선금" | "중도금" | "잔금", // Cast to enum type
          due_date: milestone.dueDate ? milestone.dueDate.toISOString().split("T")[0] : new Date().toISOString().split("T")[0], // Required field
          amount: milestone.amount,
          paid: milestone.paid ?? false,
          paid_date: milestone.paidDate ? milestone.paidDate.toISOString().split("T")[0] : null,
          memo: milestone.memo ?? null,
          created_at: now,
          updated_at: now,
        })),
      )
      if (milestoneError) throw milestoneError
    }
  }

  // If project_id changed, update both old and new project's contract_ids arrays
  if (rest.projectId !== undefined) {
    // Get current contract to find old project_id
    const { data: currentContract } = await client.from("contracts").select("project_id").eq("id", contractId).single()
    const oldProjectId = currentContract?.project_id

    // Remove from old project's contract_ids
    if (oldProjectId && oldProjectId !== rest.projectId) {
      const { data: oldProject } = await client.from("projects").select("contract_ids").eq("id", oldProjectId).single()
      if (oldProject) {
        const oldContractIds = ((oldProject.contract_ids as string[]) ?? []).filter((id) => id !== contractId)
        await client.from("projects").update({ contract_ids: oldContractIds }).eq("id", oldProjectId)
      }
    }

    // Add to new project's contract_ids
    if (rest.projectId) {
      const { data: newProject } = await client.from("projects").select("contract_ids").eq("id", rest.projectId).single()
      if (newProject) {
        const newContractIds = (newProject.contract_ids as string[]) ?? []
        if (!newContractIds.includes(contractId)) {
          await client
            .from("projects")
            .update({ contract_ids: [...newContractIds, contractId] })
            .eq("id", rest.projectId)
        }
      }
    }
  }
}

export async function deleteContract(contractId: string) {
  const client = supabase()
  const { data, error } = await client.from("contracts").select("project_id").eq("id", contractId).single()
  if (error) throw error
  
  // Delete milestones (they reference contract_id)
  await client.from("milestones").delete().eq("contract_id", contractId)
  
  // Remove contract from project's contract_ids array
  if (data.project_id) {
    const { data: project } = await client.from("projects").select("contract_ids").eq("id", data.project_id).single()
    if (project) {
      const contractIds = ((project.contract_ids as string[]) ?? []).filter((id) => id !== contractId)
      await client.from("projects").update({ contract_ids: contractIds }).eq("id", data.project_id)
    }
  }
  
  const { error: deleteError } = await client.from("contracts").delete().eq("id", contractId)
  if (deleteError) throw deleteError
}

// Milestone CRUD functions
export async function fetchMilestonesByContract(contractId: string): Promise<Milestone[]> {
  const client = supabase()
  const { data, error } = await client.from("milestones").select("*").eq("contract_id", contractId).order("due_date", { ascending: true })
  if (error) throw error
  return (data ?? []).map(mapMilestone)
}

export async function createMilestone(milestone: Omit<Milestone, "id"> & { contractId: string }): Promise<Milestone> {
  const client = supabase()
  const now = new Date().toISOString()
  const milestoneData = {
    id: generateUUID(),
    contract_id: milestone.contractId,
    kind: milestone.kind as "선금" | "중도금" | "잔금",
    due_date: milestone.dueDate ? milestone.dueDate.toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
    amount: milestone.amount,
    paid: milestone.paid ?? false,
    paid_date: milestone.paidDate ? milestone.paidDate.toISOString().split("T")[0] : null,
    memo: milestone.memo ?? null,
    created_at: now,
    updated_at: now,
  }
  const { data, error } = await client.from("milestones").insert(milestoneData).select().single()
  if (error) throw error
  
  // Update contract amount
  await updateContractAmount(milestone.contractId)
  
  return mapMilestone(data)
}

export async function updateMilestone(milestoneId: string, updates: Partial<Milestone>): Promise<Milestone> {
  const client = supabase()
  
  // First get the milestone to find contract_id
  const { data: existing, error: fetchError } = await client.from("milestones").select("contract_id").eq("id", milestoneId).single()
  if (fetchError) throw fetchError
  
  const updateData: Partial<MilestoneRow> = {}
  if (updates.kind !== undefined) updateData.kind = updates.kind as "선금" | "중도금" | "잔금"
  if (updates.dueDate !== undefined) updateData.due_date = updates.dueDate.toISOString().split("T")[0]
  if (updates.amount !== undefined) updateData.amount = updates.amount
  if (updates.paid !== undefined) updateData.paid = updates.paid
  if (updates.paidDate !== undefined) updateData.paid_date = updates.paidDate ? updates.paidDate.toISOString().split("T")[0] : null
  if (updates.memo !== undefined) updateData.memo = updates.memo ?? null
  updateData.updated_at = new Date().toISOString()
  
  const { data, error } = await client.from("milestones").update(updateData).eq("id", milestoneId).select().single()
  if (error) throw error
  
  // Update contract amount
  if (existing?.contract_id) {
    await updateContractAmount(existing.contract_id)
  }
  
  return mapMilestone(data)
}

export async function deleteMilestone(milestoneId: string): Promise<void> {
  const client = supabase()
  
  // First get the milestone to find contract_id
  const { data: existing, error: fetchError } = await client.from("milestones").select("contract_id").eq("id", milestoneId).single()
  if (fetchError) throw fetchError
  
  const { error } = await client.from("milestones").delete().eq("id", milestoneId)
  if (error) throw error
  
  // Update contract amount
  if (existing?.contract_id) {
    await updateContractAmount(existing.contract_id)
  }
}

// Helper function to update contract amount based on milestones
async function updateContractAmount(contractId: string): Promise<void> {
  const client = supabase()
  const { data: milestones, error } = await client.from("milestones").select("amount").eq("contract_id", contractId)
  if (error) throw error
  
  const totalAmount = (milestones ?? []).reduce((sum, m) => sum + m.amount, 0)
  await client.from("contracts").update({ amount: totalAmount }).eq("id", contractId)
}

export async function fetchSettings(): Promise<Settings | null> {
  const client = supabase()
  const { data } = await client.from("settings").select("*").limit(1).maybeSingle()
  if (!data) return null
  
  // Convert work_days_by_month JSONB to Record<string, string[]>
  let workDaysByMonth: Record<string, string[]> = {}
  if ((data as any).work_days_by_month && typeof (data as any).work_days_by_month === 'object') {
    workDaysByMonth = (data as any).work_days_by_month as Record<string, string[]>
  }
  
  return {
    projectTypes: data.project_types,
    devModes: data.dev_modes,
    tags: data.tags ?? [], // Handle null
    workHoursPerDay: data.work_hours_per_day,
    workDaysByMonth,
    resourceFilters: sanitizeResourceFilters((data.resource_filter_preferences as Partial<ResourceFilterPreferences> | null) ?? null),
  }
}

let resourceFilterColumnAvailable = true

function isMissingResourceColumnError(error: { code?: string | null; message?: string | null }) {
  if (!error) return false
  if (error.code === "42703") return true
  const msg = error.message ?? ""
  return msg.includes("resource_filter_preferences")
}

export async function updateSettingsRow(settings: Partial<Settings>) {
  const client = supabase()
  const { data } = await client.from("settings").select("id").limit(1).maybeSingle()
  const payload: any = {
    project_types: settings.projectTypes,
    dev_modes: settings.devModes,
    tags: settings.tags,
    work_hours_per_day: settings.workHoursPerDay,
    work_days_by_month: settings.workDaysByMonth ?? {},
    resource_filter_preferences:
      resourceFilterColumnAvailable ? sanitizeResourceFilters(settings.resourceFilters ?? DEFAULT_RESOURCE_FILTERS) : undefined,
  }
  if (data) {
    const { error } = await client.from("settings").update(payload).eq("id", data.id)
    if (error) {
      if (isMissingResourceColumnError(error) && resourceFilterColumnAvailable) {
        resourceFilterColumnAvailable = false
        const fallbackPayload = { ...payload }
        delete fallbackPayload.resource_filter_preferences
        const retry = await client.from("settings").update(fallbackPayload).eq("id", data.id)
        if (retry.error) {
          throw retry.error
        }
        return
      }
      throw error
    }
  } else {
    const payloadInsert: SettingsRow = {
      id: generateUUID(),
      ...payload,
    }
    const { error } = await client.from("settings").insert(payloadInsert)
    if (error) {
      if (isMissingResourceColumnError(error) && resourceFilterColumnAvailable) {
        resourceFilterColumnAvailable = false
        const fallbackPayload = { ...payloadInsert }
        delete fallbackPayload.resource_filter_preferences
        const retry = await client.from("settings").insert(fallbackPayload as SettingsRow)
        if (retry.error) {
          throw retry.error
        }
        return
      }
      throw error
    }
  }
}

export async function fetchTimeEntriesByDate(assigneeId: string, date: string): Promise<TimeEntry[]> {
  const client = supabase()
  const { data, error } = await client
    .from("time_entries")
    .select("*")
    .eq("assignee_id", assigneeId)
    .eq("date", date)
    .order("created_at", { ascending: false })
  if (error) throw error
  return (data ?? []).map(mapTimeEntry)
}

export async function fetchTimeEntriesByWorkItem(workItemId: string): Promise<TimeEntry[]> {
  const client = supabase()
  const { data, error } = await client
    .from("time_entries")
    .select("*")
    .eq("work_item_id", workItemId)
    .order("date", { ascending: true })
  if (error) throw error
  return (data ?? []).map(mapTimeEntry)
}

export async function fetchAllTimeEntries(): Promise<TimeEntry[]> {
  const client = supabase()
  const { data, error } = await client.from("time_entries").select("*").order("created_at", { ascending: false })
  if (error) throw error
  return (data ?? []).map(mapTimeEntry)
}

export async function createTimeEntry(entry: TimeEntry): Promise<TimeEntry> {
  const client = supabase()
  const payload = {
    id: entry.id ?? generateUUID(),
    work_item_id: entry.workItemId ?? null,
    project_id: entry.projectId,
    assignee_id: entry.assigneeId,
    date: entry.date,
    expected_hours: entry.expectedHours,
    actual_hours: entry.actualHours,
    is_modified: entry.isModified,
    notes: entry.notes ?? null,
    status: entry.status ?? null,
  }
  const { data, error } = await client.from("time_entries").insert(payload).select("*").single()
  if (error) throw error
  return mapTimeEntry(data)
}

export async function updateTimeEntry(entryId: string, updates: Partial<TimeEntry>): Promise<TimeEntry> {
  const client = supabase()
  const payload: Database["public"]["Tables"]["time_entries"]["Update"] = {
    updated_at: new Date().toISOString(),
  }
  if (updates.actualHours !== undefined) payload.actual_hours = updates.actualHours
  if (updates.expectedHours !== undefined) payload.expected_hours = updates.expectedHours
  if (updates.notes !== undefined) payload.notes = updates.notes ?? null
  if (updates.status !== undefined) payload.status = updates.status ?? null
  if (updates.isModified !== undefined) payload.is_modified = updates.isModified
  if (updates.date !== undefined) payload.date = updates.date
  if (updates.assigneeId !== undefined) payload.assignee_id = updates.assigneeId
  if (updates.projectId !== undefined) payload.project_id = updates.projectId
  if (updates.workItemId !== undefined) payload.work_item_id = updates.workItemId ?? null
  const { data, error } = await client.from("time_entries").update(payload).eq("id", entryId).select("*").single()
  if (error) throw error
  return mapTimeEntry(data)
}

export async function deleteTimeEntry(entryId: string): Promise<void> {
  const client = supabase()
  const { error } = await client.from("time_entries").delete().eq("id", entryId)
  if (error) throw error
}

export async function fetchWorkItemTemplates(): Promise<WorkItemTemplate[]> {
  const client = supabase()
  const { data, error } = await client.from("work_item_templates").select("*").order("created_at", { ascending: false })
  if (error) throw error
  return (data ?? []).map(mapWorkItemTemplate)
}

export async function createWorkItemTemplate(template: Omit<WorkItemTemplate, "id" | "createdAt" | "updatedAt">) {
  const client = supabase()
  const payload: WorkItemTemplateRow = {
    id: crypto.randomUUID(),
    name: template.name,
    project_types: template.projectTypes,
    items: template.items as unknown as Json,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await client.from("work_item_templates").insert(payload).select("*").single()
  if (error) throw error
  return mapWorkItemTemplate(data)
}

export async function updateWorkItemTemplate(
  templateId: string,
  updates: Partial<Omit<WorkItemTemplate, "id" | "createdAt" | "updatedAt">>,
) {
  const client = supabase()
  const payload: WorkItemTemplateRow = {
    id: templateId,
    name: updates.name ?? "",
    project_types: updates.projectTypes ?? [],
    items: (updates.items as unknown as Json) ?? [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  const updatePayload: Partial<WorkItemTemplateRow> = {
    updated_at: new Date().toISOString(),
  }
  if (updates.name !== undefined) updatePayload.name = updates.name
  if (updates.projectTypes !== undefined) updatePayload.project_types = updates.projectTypes
  if (updates.items !== undefined) updatePayload.items = updates.items as unknown as Json
  const { data, error } = await client
    .from("work_item_templates")
    .update(updatePayload)
    .eq("id", templateId)
    .select("*")
    .single()
  if (error) throw error
  return mapWorkItemTemplate(data)
}

export async function deleteWorkItemTemplate(templateId: string) {
  const client = supabase()
  const { error } = await client.from("work_item_templates").delete().eq("id", templateId)
  if (error) throw error
}
