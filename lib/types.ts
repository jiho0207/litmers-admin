// Core entity types for the admin system

export type PersonRole = "PM" | "Designer" | "Dev" | "No-code" | "QA" | "Sales"
export type ContractType = "정규직" | "계약직" | "프리랜서"
export type ContractCategory = "구독제" | "턴키" | "유지보수" | "POC"
export type MilestoneKind = "선금" | "중도금" | "잔금"
export type ProjectStatus = "계획" | "진행" | "완료" | "보류"
export type AuditAction = "CREATE" | "UPDATE" | "DELETE"
export type EntityType = "Company" | "Person" | "Contract" | "Project" | "WorkItem" | "Milestone" | "Setting"

export interface Contact {
  id: string
  name: string
  phone?: string
  email?: string
  isPrimary: boolean
}

export interface Company {
  id: string
  name: string
  businessRegistrationNumber?: string
  notes?: string
  contacts: Contact[]
  createdAt: Date
  updatedAt: Date
}

export interface Person {
  id: string
  name: string
  role: PersonRole
  contractType: ContractType
  email?: string | null
  secondaryEmail?: string | null
  phone?: string | null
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
  kind: MilestoneKind
  dueDate?: Date
  amount: number
  paid: boolean
  paidDate?: Date
  memo?: string
}

export interface Project {
  id: string
  name: string
  status: ProjectStatus
  // Contract information
  salesOwnerId: string
  pmOwnerId?: string
  companyId: string
  contractType: ContractCategory
  projectTypes: string[]
  devModes: string[]
  amount: number
  depositDate?: Date
  startDate?: Date
  expectedEndDate?: Date
  actualEndDate?: Date
  notes?: string
  milestones: Milestone[]
  // Work items
  workItems: WorkItem[]
  createdAt: Date
  updatedAt: Date
}

export interface WorkItem {
  id: string
  assigneeId: string
  role: PersonRole
  title: string
  memo?: string
  start: Date
  end: Date
  workloadPct: number
  estimatedWorkAmount?: number
  estimatedWorkHours?: number
  estimatedCost?: number
  status?: "예정됨" | "진행중" | "완료됨" | "지연됨"
  actuals?: WorkItemActual[]
}

export interface WorkItemActual {
  date: string // YYYY-MM-DD format
  hours: number // Daily actual work hours
}

export interface TimeEntry {
  id: string
  workItemId: string
  projectId: string
  assigneeId: string
  date: string // YYYY-MM-DD format
  expectedHours: number
  actualHours: number
  isModified: boolean
  notes?: string
  status?: string
  createdAt: Date
  updatedAt: Date
}

export interface AuditDiff {
  field: string
  before: any
  after: any
}

export interface AuditLog {
  id: string
  entityType: EntityType
  entityId: string
  action: AuditAction
  actor: string
  at: Date
  diff: AuditDiff[]
  message: string
}

export interface Settings {
  projectTypes: string[]
  devModes: string[]
  tags: string[]
  workHoursPerDay: number
  workDaysThisMonth: string[] // Array of date strings (YYYY-MM-DD) that are work days
}

export type AppRole = "admin" | "manager" | "member"

export type AuthStatus = "active" | "pending_approval" | "needs_review" | "rejected"

export interface AuthUser {
  id: string
  email: string | null
  fullName: string | null
  role: AppRole
  personId: string | null
  status?: AuthStatus
}

export interface AuthSession {
  access_token: string
  refresh_token: string
  expires_at: number | null
}

export interface LoginResponse {
  user: AuthUser
  session: AuthSession
}

export type SignupMatchType = "exact_primary" | "exact_secondary" | "partial" | "no_match"

export interface SignupResponse {
  user: AuthUser & {
    matchType: SignupMatchType
  }
  session: AuthSession | null
  message: string
}

export interface SupabaseUserSummary {
  id: string
  email: string | null
  lastSignInAt: string | null
  factors: unknown
}

export interface AppProfile {
  id: string
  role: AppRole
  email: string | null
  fullName: string | null
  personId: string | null
  metadata: Record<string, unknown>
}

export interface CurrentUserResponse {
  user: SupabaseUserSummary
  profile: AppProfile
}

export interface ApprovalSignupUser {
  id: string
  email: string | null
  fullName: string | null
  phone: string | null
  role: AppRole
  status: AuthStatus | null | undefined
}

export interface ApprovalCandidatePerson {
  id: string
  name: string | null
  role: string | null
  email: string | null
  secondaryEmail: string | null
  phone: string | null
}

export interface ApprovalRequest {
  id: string
  status: "pending" | "approved" | "rejected"
  matchType: SignupMatchType
  createdAt: string
  reviewedAt: string | null
  reviewedBy: string | null
  rejectionReason: string | null
  linkedPersonId: string | null
  user: ApprovalSignupUser
  candidatePeople: ApprovalCandidatePerson[]
  matchSummary: {
    candidateCount: number
  }
}
