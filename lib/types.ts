// Core entity types for the admin system

export type PersonRole = "PM" | "Designer" | "Dev" | "No-code" | "QA" | "Sales"
export type ContractType = "정규직" | "계약직" | "프리랜서"
export type ContractCategory = "구독제" | "턴키" | "유지보수" | "POC"
export type MilestoneKind = "선금" | "중도금" | "잔금"
export type ProjectStatus = "계획" | "진행" | "완료" | "보류"
export type AuditAction = "CREATE" | "UPDATE" | "DELETE"
export type EntityType =
  | "Company"
  | "Person"
  | "Contract"
  | "Project"
  | "WorkItem"
  | "Milestone"
  | "Setting"
  | "CompanyContact"
  | "Approval"
  | "TimeEntry"
  | "PersonPermission"
  | "AuditPolicy"

export interface Contact {
  id: string
  name: string
  phone?: string
  email?: string
  role?: string
  notes?: string
  isPrimary: boolean
}

export interface Company {
  id: string
  name: string
  businessRegistrationNumber?: string
  address?: string
  website?: string
  notes?: string
  contacts: Contact[]
  createdAt: Date
  updatedAt: Date
}

export interface Contract {
  id: string
  projectId: string
  projectName: string
  companyId: string
  salesOwnerId: string
  pmOwnerId?: string
  contractType: ContractCategory
  contractName: string
  projectTypes: string[]
  devModes: string[]
  amount: number
  contractAmount?: number
  developmentType?: string
  depositDate?: Date
  startDate?: Date
  expectedEndDate?: Date
  endDate?: Date
  actualEndDate?: Date
  status?: string
  notes?: string
  // File uploads
  srsFileUrl?: string
  estimateFileUrl?: string
  quotationFileUrl?: string
  serviceContractFileUrl?: string
  milestones: Milestone[]
  createdAt: Date
  updatedAt: Date
}

export interface Person {
  id: string
  name: string
  role: PersonRole
  contractType: ContractType
  annualSalary?: number
  skillStacks: string[]
  active: boolean
  permissions?: {
    viewAllPersonalWork: boolean // 모두의 개인 작업 접근 가능
    accessProjectManagement: boolean // 프로젝트 관리 메뉴 접근 가능
    viewProjectCosts: boolean // 프로젝트 관리 메뉴 비용 확인 가능
    accessCompanyManagement: boolean // 고객사 관리 메뉴 접근 가능
    accessPeopleManagement: boolean // 인력 관리 메뉴 접근 가능
    accessAdminDashboard: boolean // 관리자 대시보드 접근 가능
    accessSettings: boolean // 설정 메뉴 접근 가능
  }
  createdAt: Date
  updatedAt: Date
}

export interface Milestone {
  id: string
  contractId: string // Contract ID this milestone belongs to
  kind: MilestoneKind
  dueDate?: Date
  amount: number
  paid: boolean
  paidDate?: Date
  memo?: string
}

export interface Project {
  id: string
  name: string // Only field for project name in DB (NOT project_name or projectName)
  contractIds: string[] // Changed from contractId (single) to contractIds (array)
  status: ProjectStatus
  // Project information (lightweight)
  salesOwnerId: string
  pmOwnerId?: string
  companyId: string
  projectTypes: string[] // Project types (not contract-specific)
  notes?: string
  // Work items
  workItems: WorkItem[]
  // Milestones (aggregated from contracts for convenience)
  milestones?: Milestone[]
  createdAt: Date
  updatedAt: Date
}

export interface WorkItem {
  id: string
  projectId?: string
  assigneeId: string
  role: PersonRole
  title: string
  memo?: string
  start: Date
  end: Date
  workloadPct: number
  estimatedHours?: number
  estimatedCost?: number
  actualCost?: number
  actualHours?: number
  status?: "예정됨" | "진행중" | "완료됨" | "지연됨"
  actuals?: WorkItemActual[]
}

export interface WorkItemTemplateItem {
  role: PersonRole
  title: string
  workloadPct: number
  durationDays: number
  assigneeId?: string
  notes?: string
}

export interface WorkItemTemplate {
  id: string
  name: string
  projectTypes: string[]
  items: WorkItemTemplateItem[]
  createdAt: Date
  updatedAt: Date
}

export interface WorkItemActual {
  date: string // YYYY-MM-DD format
  hours: number // Daily actual work hours
}

export interface TimeEntry {
  id: string
  workItemId?: string
  projectId: string
  assigneeId: string
  date: string // YYYY-MM-DD format
  expectedHours?: number // Computed dynamically, not stored in DB
  actualHours: number
  isModified?: boolean
  notes?: string
  status?: string
  createdAt: Date
  updatedAt: Date
  isOvertime?: boolean // Computed: true if non-workday and actualHours > 0
}

export interface AuditDiff {
  field: string
  before: unknown
  after: unknown
}

export interface AuditLog {
  id: string
  entityType: EntityType | string
  entityId: string | null
  action: AuditAction
  actor: string
  actorId?: string | null
  at: Date
  performedAt: Date
  diff: AuditDiff[]
  message: string
  oldValues?: Record<string, unknown> | null
  newValues?: Record<string, unknown> | null
  ipAddress?: string | null
  userAgent?: string | null
  sessionId?: string | null
}

export interface Settings {
  projectTypes: string[]
  devModes: string[]
  tags: string[]
  workHoursPerDay: number
  workDaysByMonth: Record<string, string[]> // Monthly work days: {"YYYY-MM": ["YYYY-MM-DD", ...]}
  resourceFilters?: ResourceFilterPreferences
}

export type ResourceDatePreset = "this_week" | "next_week" | "this_month" | "next_month" | "custom"
export type ResourceStatusFilter = "overloaded" | "optimal" | "available" | "unassigned"

export interface ResourceFilterPreferences {
  datePreset: ResourceDatePreset
  customRange?: {
    from?: string | null
    to?: string | null
  }
  roles: PersonRole[]
  contractTypes: ContractType[]
  statuses: ResourceStatusFilter[]
  search: string
}

export const DEFAULT_RESOURCE_FILTERS: ResourceFilterPreferences = {
  datePreset: "this_week",
  customRange: undefined,
  roles: [],
  contractTypes: [],
  statuses: [],
  search: "",
}
