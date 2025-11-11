import { getBrowserSupabaseClient } from "@/lib/supabase/client"
import type { Database } from "@/lib/supabase/types.gen"
import type {
  Company,
  Contact,
  Person,
  Contract,
  Project,
  Milestone,
  WorkItem,
  Settings,
  TimeEntry,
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

const toDate = (value: string | null) => (value ? new Date(value) : undefined)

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
  kind: row.kind as Milestone["kind"],
  dueDate: toDate(row.due_date),
  amount: row.amount,
  paid: row.paid,
  paidDate: toDate(row.paid_date),
  memo: row.memo ?? undefined,
})

const mapWorkItem = (row: WorkItemRow): WorkItem => ({
  id: row.id,
  assigneeId: row.assignee_id,
  role: row.role as WorkItem["role"],
  title: row.title,
  memo: row.memo ?? undefined,
  start: new Date(row.start_date),
  end: new Date(row.end_date),
  workloadPct: row.workload_pct,
  estimatedWorkAmount: row.estimated_work_amount ?? undefined,
  estimatedWorkHours: row.estimated_work_hours ?? undefined,
  estimatedCost: row.estimated_cost ?? undefined,
  status: row.status ?? undefined,
})

const mapProject = (
  row: ProjectRow & { milestones?: MilestoneRow[]; work_items?: WorkItemRow[] },
): Project => ({
  id: row.id,
  name: row.name,
  status: row.status as Project["status"],
  salesOwnerId: row.sales_owner_id,
  pmOwnerId: row.pm_owner_id ?? undefined,
  companyId: row.company_id,
  contractType: row.contract_type as Project["contractType"],
  projectTypes: row.project_types ?? [],
  devModes: row.dev_modes ?? [],
  amount: row.amount,
  depositDate: toDate(row.deposit_date),
  startDate: toDate(row.start_date),
  expectedEndDate: toDate(row.expected_end_date),
  actualEndDate: toDate(row.actual_end_date),
  notes: row.notes ?? undefined,
  milestones: (row.milestones ?? []).map(mapMilestone),
  workItems: (row.work_items ?? []).map(mapWorkItem),
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
})

const mapContract = (
  row: ContractRow & { milestones?: MilestoneRow[] },
): Contract => ({
  id: row.id,
  projectId: row.project_id,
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
  milestones: (row.milestones ?? []).map(mapMilestone),
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
})

const mapTimeEntry = (row: TimeEntryRow): TimeEntry => ({
  id: row.id,
  workItemId: row.work_item_id,
  projectId: row.project_id,
  assigneeId: row.assignee_id,
  date: row.date,
  expectedHours: row.expected_hours,
  actualHours: row.actual_hours,
  isModified: row.is_modified,
  notes: row.notes ?? undefined,
  status: row.status ?? undefined,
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
  return company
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
  const client = supabase()
  const { data: projectRows, error } = await client.from("projects").select("*").order("created_at", { ascending: false })
  if (error) throw error

  const projects = projectRows ?? []
  if (!projects.length) {
    return []
  }

  const projectIds = projects.map((project) => project.id)

  const [{ data: milestoneRows, error: milestoneError }, { data: workItemRows, error: workItemError }] = await Promise.all([
    client.from("milestones").select("*").in("project_id", projectIds),
    client.from("work_items").select("*").in("project_id", projectIds),
  ])

  if (milestoneError) throw milestoneError
  if (workItemError) throw workItemError

  const milestonesByProject = new Map<string, MilestoneRow[]>()
  ;(milestoneRows ?? []).forEach((milestone) => {
    if (!milestonesByProject.has(milestone.project_id)) {
      milestonesByProject.set(milestone.project_id, [])
    }
    milestonesByProject.get(milestone.project_id)!.push(milestone)
  })

  const workItemsByProject = new Map<string, WorkItemRow[]>()
  ;(workItemRows ?? []).forEach((item) => {
    if (!workItemsByProject.has(item.project_id)) {
      workItemsByProject.set(item.project_id, [])
    }
    workItemsByProject.get(item.project_id)!.push(item)
  })

  return projects.map((project) =>
    mapProject({
      ...project,
      milestones: milestonesByProject.get(project.id) ?? [],
      work_items: workItemsByProject.get(project.id) ?? [],
    }),
  )
}

export async function createProject(project: Project) {
  const client = supabase()
  const { milestones, workItems, ...rest } = project
  const { error } = await client.from("projects").insert({
    id: rest.id,
    name: rest.name,
    status: rest.status,
    company_id: rest.companyId,
    sales_owner_id: rest.salesOwnerId,
    pm_owner_id: rest.pmOwnerId ?? null,
    contract_type: rest.contractType,
    project_types: rest.projectTypes,
    dev_modes: rest.devModes,
    amount: rest.amount,
    deposit_date: rest.depositDate?.toISOString() ?? null,
    start_date: rest.startDate?.toISOString() ?? null,
    expected_end_date: rest.expectedEndDate?.toISOString() ?? null,
    actual_end_date: rest.actualEndDate?.toISOString() ?? null,
    notes: rest.notes ?? null,
  })
  if (error) throw error

  if (milestones.length) {
    await client.from("milestones").insert(
      milestones.map((milestone) => ({
        id: milestone.id,
        project_id: rest.id,
        kind: milestone.kind,
        due_date: milestone.dueDate?.toISOString() ?? null,
        amount: milestone.amount,
        paid: milestone.paid,
        paid_date: milestone.paidDate?.toISOString() ?? null,
        memo: milestone.memo ?? null,
      })),
    )
  }

  if (workItems.length) {
    await client.from("work_items").insert(
      workItems.map((item) => ({
        id: item.id,
        project_id: rest.id,
        assignee_id: item.assigneeId,
        role: item.role,
        title: item.title,
        memo: item.memo ?? null,
        start_date: item.start.toISOString(),
        end_date: item.end.toISOString(),
        workload_pct: item.workloadPct,
        estimated_work_amount: item.estimatedWorkAmount ?? null,
        estimated_work_hours: item.estimatedWorkHours ?? null,
        estimated_cost: item.estimatedCost ?? null,
        status: item.status ?? null,
      })),
    )
  }
}

export async function updateProject(projectId: string, updates: Partial<Project>) {
  const client = supabase()
  const { milestones, workItems, ...rest } = updates
  if (Object.keys(rest).length > 0) {
    const { error } = await client
      .from("projects")
      .update({
        name: rest.name,
        status: rest.status,
        company_id: rest.companyId,
        sales_owner_id: rest.salesOwnerId,
        pm_owner_id: rest.pmOwnerId ?? null,
        contract_type: rest.contractType,
        project_types: rest.projectTypes,
        dev_modes: rest.devModes,
        amount: rest.amount,
        deposit_date: rest.depositDate?.toISOString() ?? null,
        start_date: rest.startDate?.toISOString() ?? null,
        expected_end_date: rest.expectedEndDate?.toISOString() ?? null,
        actual_end_date: rest.actualEndDate?.toISOString() ?? null,
        notes: rest.notes ?? null,
      })
      .eq("id", projectId)
    if (error) throw error
  }

  if (milestones) {
    await client.from("milestones").delete().eq("project_id", projectId)
    if (milestones.length) {
      await client.from("milestones").insert(
        milestones.map((milestone) => ({
          id: milestone.id,
          project_id: projectId,
          kind: milestone.kind,
          due_date: milestone.dueDate?.toISOString() ?? null,
          amount: milestone.amount,
          paid: milestone.paid,
          paid_date: milestone.paidDate?.toISOString() ?? null,
          memo: milestone.memo ?? null,
        })),
      )
    }
  }

  if (workItems) {
    await client.from("work_items").delete().eq("project_id", projectId)
    if (workItems.length) {
      await client.from("work_items").insert(
        workItems.map((item) => ({
          id: item.id,
          project_id: projectId,
          assignee_id: item.assigneeId,
          role: item.role,
          title: item.title,
          memo: item.memo ?? null,
          start_date: item.start.toISOString(),
          end_date: item.end.toISOString(),
          workload_pct: item.workloadPct,
          estimated_work_amount: item.estimatedWorkAmount ?? null,
          estimated_work_hours: item.estimatedWorkHours ?? null,
          estimated_cost: item.estimatedCost ?? null,
          status: item.status ?? null,
        })),
      )
    }
  }
}

export async function deleteProject(projectId: string) {
  const client = supabase()
  await client.from("milestones").delete().eq("project_id", projectId)
  await client.from("work_items").delete().eq("project_id", projectId)
  const { error } = await client.from("projects").delete().eq("id", projectId)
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
    deposit_date: rest.depositDate?.toISOString() ?? null,
    start_date: rest.startDate?.toISOString() ?? null,
    expected_end_date: rest.expectedEndDate?.toISOString() ?? null,
    actual_end_date: rest.actualEndDate?.toISOString() ?? null,
    status: rest.status ?? null,
    notes: rest.notes ?? null,
  })
  if (error) throw error

  if (milestones.length) {
    await client.from("milestones").insert(
      milestones.map((milestone) => ({
        id: milestone.id,
        project_id: rest.projectId,
        kind: milestone.kind,
        due_date: milestone.dueDate?.toISOString() ?? null,
        amount: milestone.amount,
        paid: milestone.paid,
        paid_date: milestone.paidDate?.toISOString() ?? null,
        memo: milestone.memo ?? null,
      })),
    )
  }
}

export async function updateContract(contractId: string, updates: Partial<Contract>) {
  const client = supabase()
  const { milestones, ...rest } = updates
  if (Object.keys(rest).length > 0) {
    const { error } = await client
      .from("contracts")
      .update({
        project_id: rest.projectId,
        project_name: rest.projectName,
        company_id: rest.companyId,
        sales_owner_id: rest.salesOwnerId,
        pm_owner_id: rest.pmOwnerId ?? null,
        contract_type: rest.contractType,
        project_types: rest.projectTypes,
        dev_modes: rest.devModes,
        amount: rest.amount,
        deposit_date: rest.depositDate?.toISOString() ?? null,
        start_date: rest.startDate?.toISOString() ?? null,
        expected_end_date: rest.expectedEndDate?.toISOString() ?? null,
        actual_end_date: rest.actualEndDate?.toISOString() ?? null,
        status: rest.status ?? null,
        notes: rest.notes ?? null,
      })
      .eq("id", contractId)
    if (error) throw error
  }

  if (milestones) {
    await client.from("milestones").delete().eq("project_id", updates.projectId ?? "")
    if (milestones.length) {
      await client.from("milestones").insert(
        milestones.map((milestone) => ({
          id: milestone.id,
          project_id: updates.projectId ?? "",
          kind: milestone.kind,
          due_date: milestone.dueDate?.toISOString() ?? null,
          amount: milestone.amount,
          paid: milestone.paid,
          paid_date: milestone.paidDate?.toISOString() ?? null,
          memo: milestone.memo ?? null,
        })),
      )
    }
  }
}

export async function deleteContract(contractId: string) {
  const client = supabase()
  const { data, error } = await client.from("contracts").select("project_id").eq("id", contractId).single()
  if (error) throw error
  await client.from("milestones").delete().eq("project_id", data.project_id)
  const { error: deleteError } = await client.from("contracts").delete().eq("id", contractId)
  if (deleteError) throw deleteError
}

export async function fetchSettings(): Promise<Settings | null> {
  const client = supabase()
  const { data } = await client.from("settings").select("*").limit(1).maybeSingle()
  if (!data) return null
  return {
    projectTypes: data.project_types,
    devModes: data.dev_modes,
    tags: data.tags,
    workHoursPerDay: data.work_hours_per_day,
    workDaysThisMonth: data.work_days_this_month,
  }
}

export async function updateSettingsRow(settings: Partial<Settings>) {
  const client = supabase()
  const { data } = await client.from("settings").select("id").limit(1).maybeSingle()
  const payload: Partial<SettingsRow> = {
    project_types: settings.projectTypes,
    dev_modes: settings.devModes,
    tags: settings.tags,
    work_hours_per_day: settings.workHoursPerDay,
    work_days_this_month: settings.workDaysThisMonth,
  }
  if (data) {
    await client.from("settings").update(payload).eq("id", data.id)
  } else {
    await client.from("settings").insert({
      id: crypto.randomUUID(),
      ...payload,
    } as SettingsRow)
  }
}

export async function fetchTimeEntriesByDate(assigneeId: string, date: string) {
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

export async function fetchTimeEntriesByWorkItem(workItemId: string) {
  const client = supabase()
  const { data, error } = await client
    .from("time_entries")
    .select("*")
    .eq("work_item_id", workItemId)
    .order("created_at", { ascending: false })
  if (error) throw error
  return (data ?? []).map(mapTimeEntry)
}

export async function createTimeEntry(entry: TimeEntry) {
  const client = supabase()
  const { error } = await client.from("time_entries").insert({
    id: entry.id,
    work_item_id: entry.workItemId,
    project_id: entry.projectId,
    assignee_id: entry.assigneeId,
    date: entry.date,
    expected_hours: entry.expectedHours,
    actual_hours: entry.actualHours,
    is_modified: entry.isModified,
    notes: entry.notes ?? null,
    status: entry.status ?? null,
  })
  if (error) throw error
}

export async function updateTimeEntry(entryId: string, updates: Partial<TimeEntry>) {
  const client = supabase()
  const { error } = await client
    .from("time_entries")
    .update({
      actual_hours: updates.actualHours,
      expected_hours: updates.expectedHours,
      notes: updates.notes ?? null,
      status: updates.status ?? null,
      is_modified: updates.isModified,
    })
    .eq("id", entryId)
  if (error) throw error
}

export async function deleteTimeEntry(entryId: string) {
  const client = supabase()
  const { error } = await client.from("time_entries").delete().eq("id", entryId)
  if (error) throw error
}
