# 소프트웨어 요구사항 명세서 (SRS)
## 리트머스 통합 관리 시스템

**문서 버전:** 1.0  
**작성일:** 2025년 1월  
**대상:** 개발팀  

---

## 1. 시스템 개요

### 1.1 목적
리트머스 통합 관리 시스템은 외주 개발사인 리트머스의 모든 관리 업무를 통합하는 웹 기반 관리 플랫폼입니다. 프로젝트 관리, 인력 관리, 고객사 관리, 계약 관리, 입금 관리 등 핵심 업무 프로세스를 하나의 시스템에서 처리할 수 있도록 설계되었습니다.

### 1.2 범위
- **사용자 규모:** 최대 100명 (관리자 + 일반 직원)
- **배포 환경:** 클라우드 기반 (Vercel)
- **지원 디바이스:** 데스크톱 모니터 (반응형 웹)
- **주요 기능 영역:**
  - 관리자 대시보드
  - 프로젝트 관리
  - 고객사 관리
  - 인력 관리
  - 계약 관리
  - 개인 작업 관리
  - 감사 로그
  - 시스템 설정

### 1.3 기술 스택
- **프론트엔드:** Next.js 16 (App Router), React 19.2, TypeScript
- **UI 라이브러리:** shadcn/ui, Tailwind CSS v4, Radix UI
- **상태 관리:** 커스텀 DataStore (Observer 패턴)
- **데이터베이스:** Supabase (PostgreSQL)
- **배포:** Vercel
- **향후 연동:** 세금계산서 발행 API, Microsoft Word, Microsoft Teams

---

## 2. 기능 요구사항

### 2.1 사용자 역할 및 권한

#### 2.1.1 역할 정의
- **관리자 (Admin):** 모든 기능 접근 가능
- **일반 직원 (Employee):** 권한에 따라 제한된 기능 접근

#### 2.1.2 권한 체계
각 사용자는 다음 7가지 권한을 개별적으로 부여받을 수 있습니다:

| 권한 코드 | 권한 명 | 설명 |
|---------|--------|------|
| `viewAllPersonalWork` | 모두의 개인 작업 접근 | 다른 사용자의 개인 작업 조회 가능 |
| `accessProjectManagement` | 프로젝트 관리 메뉴 접근 | 프로젝트 관리 메뉴 접근 가능 |
| `viewProjectCosts` | 프로젝트 비용 확인 | 프로젝트의 비용 정보 조회 가능 |
| `accessCompanyManagement` | 고객사 관리 메뉴 접근 | 고객사 관리 메뉴 접근 가능 |
| `accessPeopleManagement` | 인력 관리 메뉴 접근 | 인력 관리 메뉴 접근 가능 |
| `accessAdminDashboard` | 관리자 대시보드 접근 | 관리자 대시보드 접근 가능 |
| `accessSettings` | 설정 메뉴 접근 | 시스템 설정 메뉴 접근 가능 |

**기본 권한:** 모든 사용자는 자신의 개인 작업만 조회 가능

### 2.2 관리자 대시보드

#### 2.2.1 KPI 카드
- **표시 항목:**
  - 진행 중인 프로젝트 수
  - 이번 달 입금 예정 금액
  - 활성 인력 수
  - 이번 달 정산 예정 금액
- **기능:**
  - 실시간 데이터 업데이트
  - 전월 대비 증감률 표시 (향후 구현)

#### 2.2.2 입금 캘린더
- **표시 항목:**
  - 월별 입금 예정 일정
  - 입금 완료/미완료 상태
  - 프로젝트별 입금 금액
- **기능:**
  - 입금 추가/수정/삭제
  - 입금 완료 처리
  - 프로젝트 마일스톤 기반 자동 입력

#### 2.2.3 입금 추가 기능
- **입력 방식:**
  1. **기타:** 직접 입력
  2. **프로젝트 선택:** 프로젝트의 마일스톤 선택 시 자동 입력
     - 구분 (선금/중도금/잔금)
     - 입금 예정 금액
     - 입금 예정일
     - 메모

#### 2.2.4 정산 목록
- **표시 항목:**
  - 인력별 이번 달 정산 예정 금액
  - 계약 유형 (정규직/계약직/프리랜서)
  - 정산 상태
- **기능:**
  - 정산 완료 처리
  - 정산 내역 조회

#### 2.2.5 최근 감사 로그
- **표시 항목:**
  - 최근 시스템 변경 이력 (최대 10개)
  - 변경 유형 (생성/수정/삭제)
  - 변경 주체
  - 변경 시간
- **기능:**
  - 전체 감사 로그 페이지로 이동

### 2.3 프로젝트 관리

#### 2.3.1 프로젝트 목록
- **표시 항목:**
  - 프로젝트명
  - 고객사
  - 상태 (계획/진행/완료/보류)
  - 계약 유형 (구독제/턴키/유지보수/POC)
  - 계약 금액
  - 시작일/종료일
  - PM 담당자
- **기능:**
  - 프로젝트 추가/수정/삭제
  - 프로젝트 상세 조회
  - 필터링 (상태, 계약 유형, 담당자)
  - 정렬 (이름, 금액, 날짜)
  - 검색 (프로젝트명, 고객사명)

#### 2.3.2 프로젝트 상세
- **탭 구성:**
  1. **개요:** 기본 정보, 계약 정보, 일정
  2. **작업:** 작업 목록, 작업 추가/수정/삭제
  3. **비용:** 비용 시각화, 예상/실제 비용 비교
  4. **타임라인:** 프로젝트 일정 시각화

#### 2.3.3 프로젝트 등록
- **입력 항목:**
  - **기본 정보:**
    - 프로젝트명 (필수)
    - 고객사 선택 (필수)
    - 상태 (필수)
  - **계약 정보:**
    - 영업 담당자 (필수)
    - PM 담당자
    - 계약 유형 (필수)
    - 프로젝트 유형 (다중 선택)
    - 개발 방식 (다중 선택)
    - 계약 금액 (필수)
  - **일정:**
    - 계약금 입금일
    - 시작일
    - 종료 예정일
    - 실제 종료일
  - **마일스톤:**
    - 구분 (선금/중도금/잔금)
    - 금액
    - 예정일
    - 메모
  - **메모**

#### 2.3.4 작업 관리
- **작업 항목:**
  - 담당자 (필수)
  - 역할 (PM/Designer/Dev/No-code/QA/Sales)
  - 작업명 (필수)
  - 시작일/종료일 (필수)
  - 업무 비중 (%) (필수)
  - 예상 작업량 (MD)
  - 예상 작업 시간 (시간)
  - 예상 비용
  - 메모
- **기능:**
  - 작업 추가/수정/삭제
  - 작업 배정
  - 작업 상태 추적 (예정됨/진행중/완료됨/지연됨)
  - 실제 작업 시간 기록

#### 2.3.5 비용 시각화
- **표시 항목:**
  - 총 계약 금액
  - 예상 비용 (인건비 기반)
  - 실제 비용 (실제 작업 시간 기반)
  - 비용 진행률 (프로그레스 바)
- **계산 로직:**
  - 예상 비용 = Σ(작업별 예상 비용)
  - 실제 비용 = Σ(작업별 실제 작업 시간 × 시간당 단가)
  - 시간당 단가 = 연봉 / (근무일수 × 일일 근무 시간)

### 2.4 고객사 관리

#### 2.4.1 고객사 목록
- **표시 항목:**
  - 고객사명
  - 사업자등록번호
  - 주 담당자
  - 연락처
  - 프로젝트 수
- **기능:**
  - 고객사 추가/수정/삭제
  - 고객사 상세 조회
  - 검색 (고객사명, 담당자명)

#### 2.4.2 고객사 상세
- **탭 구성:**
  1. **개요:** 기본 정보, 담당자 목록
  2. **프로젝트:** 해당 고객사의 프로젝트 목록
  3. **계약:** 해당 고객사의 계약 목록 (향후 구현)

#### 2.4.3 고객사 등록
- **입력 항목:**
  - 고객사명 (필수)
  - 사업자등록번호
  - 메모
  - **담당자 정보:**
    - 이름 (필수)
    - 전화번호
    - 이메일
    - 주 담당자 여부

### 2.5 인력 관리

#### 2.5.1 인력 목록
- **표시 항목:**
  - 이름
  - 역할 (PM/Designer/Dev/No-code/QA/Sales)
  - 계약 유형 (정규직/계약직/프리랜서)
  - 연봉
  - 기술 스택
  - 활성 상태
- **기능:**
  - 인력 추가/수정/삭제
  - 인력 상세 조회
  - 필터링 (역할, 계약 유형, 활성 상태)
  - 검색 (이름, 기술 스택)

#### 2.5.2 인력 상세
- **탭 구성:**
  1. **개요:** 기본 정보, 권한 설정
  2. **배정된 작업:** 현재 배정된 작업 목록
  3. **작업 이력:** 과거 작업 이력

#### 2.5.3 인력 등록
- **입력 항목:**
  - 이름 (필수)
  - 역할 (필수)
  - 계약 유형 (필수)
  - 연봉
  - 기술 스택 (다중 입력)
  - 활성 상태
  - **권한 설정:**
    - 7가지 권한 개별 설정
    - 모두 허용/비허용 토글

### 2.6 개인 작업 관리

#### 2.6.1 개인 작업 대시보드
- **표시 항목:**
  - 오늘의 작업 목록
  - 이번 주 작업 목록
  - 배정된 작업 목록
- **기능:**
  - 작업 상태 확인
  - 작업 완료 처리
  - 완료된 작업 숨김/표시
  - 작업 시간 기록

#### 2.6.2 작업 시간 기록
- **입력 항목:**
  - 작업 선택
  - 날짜
  - 예상 시간
  - 실제 시간
  - 메모
- **기능:**
  - 일별 작업 시간 기록
  - 작업 시간 수정
  - 작업 시간 통계

### 2.7 감사 로그

#### 2.7.1 감사 로그 목록
- **표시 항목:**
  - 변경 시간
  - 변경 주체
  - 엔티티 유형 (Company/Person/Contract/Project/WorkItem/Milestone/Setting)
  - 변경 유형 (CREATE/UPDATE/DELETE)
  - 변경 내용
- **기능:**
  - 필터링 (엔티티 유형, 변경 유형, 날짜 범위)
  - 검색 (변경 주체, 엔티티 ID)
  - 변경 내역 상세 조회

### 2.8 시스템 설정

#### 2.8.1 프로젝트 설정
- **설정 항목:**
  - 프로젝트 유형 관리 (추가/삭제)
  - 개발 방식 관리 (추가/삭제)
  - 태그 관리 (추가/삭제)

#### 2.8.2 근무 설정
- **설정 항목:**
  - 일일 근무 시간 (기본값: 8시간)
  - 이번 달 근무일 설정 (캘린더 기반)

---

## 3. 데이터 모델

### 3.1 핵심 엔티티

#### 3.1.1 Company (고객사)
\`\`\`typescript
interface Company {
  id: string
  name: string
  businessRegistrationNumber?: string
  notes?: string
  contacts: Contact[]
  createdAt: Date
  updatedAt: Date
}

interface Contact {
  id: string
  name: string
  phone?: string
  email?: string
  isPrimary: boolean
}
\`\`\`

#### 3.1.2 Person (인력)
\`\`\`typescript
interface Person {
  id: string
  name: string
  role: PersonRole // "PM" | "Designer" | "Dev" | "No-code" | "QA" | "Sales"
  contractType: ContractType // "정규직" | "계약직" | "프리랜서"
  annualSalary?: number
  skillStacks: string[]
  active: boolean
  permissions?: {
    viewAllPersonalWork: boolean
    accessProjectManagement: boolean
    viewProjectCosts: boolean
    accessCompanyManagement: boolean
    accessPeopleManagement: boolean
    accessAdminDashboard: boolean
    accessSettings: boolean
  }
  createdAt: Date
  updatedAt: Date
}
\`\`\`

#### 3.1.3 Project (프로젝트)
\`\`\`typescript
interface Project {
  id: string
  name: string
  status: ProjectStatus // "계획" | "진행" | "완료" | "보류"
  salesOwnerId: string
  pmOwnerId?: string
  companyId: string
  contractType: ContractCategory // "구독제" | "턴키" | "유지보수" | "POC"
  projectTypes: string[]
  devModes: string[]
  amount: number
  depositDate?: Date
  startDate?: Date
  expectedEndDate?: Date
  actualEndDate?: Date
  notes?: string
  milestones: Milestone[]
  workItems: WorkItem[]
  createdAt: Date
  updatedAt: Date
}
\`\`\`

#### 3.1.4 WorkItem (작업)
\`\`\`typescript
interface WorkItem {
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

interface WorkItemActual {
  date: string // YYYY-MM-DD
  hours: number
}
\`\`\`

#### 3.1.5 Milestone (마일스톤)
\`\`\`typescript
interface Milestone {
  id: string
  kind: MilestoneKind // "선금" | "중도금" | "잔금"
  dueDate?: Date
  amount: number
  paid: boolean
  paidDate?: Date
  memo?: string
}
\`\`\`

#### 3.1.6 TimeEntry (시간 기록)
\`\`\`typescript
interface TimeEntry {
  id: string
  workItemId: string
  projectId: string
  assigneeId: string
  date: string // YYYY-MM-DD
  expectedHours: number
  actualHours: number
  isModified: boolean
  notes?: string
  status?: string
  createdAt: Date
  updatedAt: Date
}
\`\`\`

#### 3.1.7 AuditLog (감사 로그)
\`\`\`typescript
interface AuditLog {
  id: string
  entityType: EntityType
  entityId: string
  action: AuditAction // "CREATE" | "UPDATE" | "DELETE"
  actor: string
  at: Date
  diff: AuditDiff[]
  message: string
}

interface AuditDiff {
  field: string
  before: any
  after: any
}
\`\`\`

#### 3.1.8 Settings (설정)
\`\`\`typescript
interface Settings {
  projectTypes: string[]
  devModes: string[]
  tags: string[]
  workHoursPerDay: number
  workDaysThisMonth: string[] // YYYY-MM-DD[]
}
\`\`\`

### 3.2 엔티티 관계도

\`\`\`
Company (1) ─────< (N) Project
Person (1) ─────< (N) Project (as salesOwner)
Person (1) ─────< (N) Project (as pmOwner)
Project (1) ─────< (N) WorkItem
Person (1) ─────< (N) WorkItem (as assignee)
WorkItem (1) ─────< (N) TimeEntry
\`\`\`

---

## 4. 비기능 요구사항

### 4.1 성능 요구사항
- **응답 시간:**
  - 페이지 로드: 2초 이내
  - API 응답: 500ms 이내
  - 검색/필터링: 1초 이내
- **동시 사용자:** 최대 100명
- **데이터 처리:**
  - 프로젝트: 최대 1,000개
  - 인력: 최대 100명
  - 작업: 최대 10,000개

### 4.2 보안 요구사항
- **인증:**
  - Supabase Auth 기반 이메일/비밀번호 인증
  - 세션 관리 (JWT 토큰)
  - 자동 로그아웃 (24시간 후)
- **권한 제어:**
  - 역할 기반 접근 제어 (RBAC)
  - 7가지 세분화된 권한 체계
  - 기본 권한: 자신의 개인 작업만 조회
- **데이터 보안:**
  - HTTPS 통신
  - Row Level Security (RLS) 적용
  - 민감 정보 암호화 (연봉, 계약 금액 등)

### 4.3 가용성 요구사항
- **업타임:** 99.5% 이상
- **백업:**
  - 일일 자동 백업
  - 백업 보관 기간: 30일
  - 복구 시간 목표 (RTO): 4시간
  - 복구 시점 목표 (RPO): 24시간

### 4.4 확장성 요구사항
- **수평 확장:** Vercel 자동 스케일링
- **데이터베이스:** Supabase 자동 스케일링
- **향후 확장:**
  - 사용자 수: 100명 → 500명
  - 프로젝트 수: 1,000개 → 10,000개

### 4.5 유지보수성 요구사항
- **코드 품질:**
  - TypeScript 엄격 모드
  - ESLint/Prettier 적용
  - 컴포넌트 단위 개발
- **문서화:**
  - 코드 주석
  - API 문서
  - 사용자 매뉴얼
- **모니터링:**
  - 에러 로깅 (Sentry 등)
  - 성능 모니터링 (Vercel Analytics)
  - 사용자 행동 분석

### 4.6 호환성 요구사항
- **브라우저:**
  - Chrome (최신 버전)
  - Edge (최신 버전)
  - Safari (최신 버전)
  - Firefox (최신 버전)
- **디바이스:**
  - 데스크톱 (1920x1080 이상 권장)
  - 태블릿 (1024x768 이상)

---

## 5. 시스템 아키텍처

### 5.1 전체 아키텍처

\`\`\`
┌─────────────────────────────────────────────────────────┐
│                     Client (Browser)                     │
│  ┌───────────────────────────────────────────────────┐  │
│  │         Next.js 16 App (React 19.2)               │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────┐  │  │
│  │  │   Pages     │  │ Components  │  │  Hooks   │  │  │
│  │  └─────────────┘  └─────────────┘  └──────────┘  │  │
│  │  ┌─────────────────────────────────────────────┐  │  │
│  │  │          DataStore (State Management)       │  │  │
│  │  └─────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                            │
                            │ HTTPS
                            ▼
┌─────────────────────────────────────────────────────────┐
│                    Vercel (Hosting)                      │
│  ┌───────────────────────────────────────────────────┐  │
│  │              Next.js Server                       │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────┐  │  │
│  │  │ API Routes  │  │   Server    │  │  Server  │  │  │
│  │  │             │  │  Actions    │  │  Comps   │  │  │
│  │  └─────────────┘  └─────────────┘  └──────────┘  │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                            │
                            │ PostgreSQL Protocol
                            ▼
┌─────────────────────────────────────────────────────────┐
│                  Supabase (Backend)                      │
│  ┌───────────────────────────────────────────────────┐  │
│  │              PostgreSQL Database                  │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────┐  │  │
│  │  │   Tables    │  │     RLS     │  │  Indexes │  │  │
│  │  └─────────────┘  └─────────────┘  └──────────┘  │  │
│  └───────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────┐  │
│  │                  Auth Service                     │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
\`\`\`

### 5.2 상태 관리 아키텍처

**DataStore (Observer 패턴):**
- 클라이언트 측 상태 관리
- 구독/알림 메커니즘
- 자동 감사 로그 생성
- 낙관적 업데이트 (Optimistic Update)

\`\`\`typescript
class DataStore {
  // 데이터 저장소
  companies: Company[]
  people: Person[]
  projects: Project[]
  auditLogs: AuditLog[]
  timeEntries: TimeEntry[]
  settings: Settings
  
  // 구독자 관리
  private listeners: Set<() => void>
  
  // CRUD 메서드
  addCompany(company, actor)
  updateCompany(id, updates, actor)
  deleteCompany(id, actor)
  // ... 기타 엔티티 메서드
  
  // 감사 로그 자동 생성
  private createAuditLog(entityType, entityId, action, actor, diff)
}
\`\`\`

### 5.3 데이터베이스 스키마

#### 5.3.1 테이블 구조

**companies**
\`\`\`sql
CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  business_registration_number VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE company_contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  email VARCHAR(255),
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
\`\`\`

**people**
\`\`\`sql
CREATE TABLE people (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  contract_type VARCHAR(50) NOT NULL,
  annual_salary DECIMAL(15, 2),
  skill_stacks TEXT[],
  active BOOLEAN DEFAULT TRUE,
  permissions JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
\`\`\`

**projects**
\`\`\`sql
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL,
  sales_owner_id UUID REFERENCES people(id),
  pm_owner_id UUID REFERENCES people(id),
  company_id UUID REFERENCES companies(id),
  contract_type VARCHAR(50) NOT NULL,
  project_types TEXT[],
  dev_modes TEXT[],
  amount DECIMAL(15, 2) NOT NULL,
  deposit_date DATE,
  start_date DATE,
  expected_end_date DATE,
  actual_end_date DATE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE milestones (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  kind VARCHAR(50) NOT NULL,
  due_date DATE,
  amount DECIMAL(15, 2) NOT NULL,
  paid BOOLEAN DEFAULT FALSE,
  paid_date DATE,
  memo TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE work_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  assignee_id UUID REFERENCES people(id),
  role VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  memo TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  workload_pct INTEGER NOT NULL,
  estimated_work_amount DECIMAL(10, 2),
  estimated_work_hours DECIMAL(10, 2),
  estimated_cost DECIMAL(15, 2),
  status VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE work_item_actuals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  work_item_id UUID REFERENCES work_items(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  hours DECIMAL(5, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
\`\`\`

**time_entries**
\`\`\`sql
CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  work_item_id UUID REFERENCES work_items(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id),
  assignee_id UUID REFERENCES people(id),
  date DATE NOT NULL,
  expected_hours DECIMAL(5, 2) NOT NULL,
  actual_hours DECIMAL(5, 2) NOT NULL,
  is_modified BOOLEAN DEFAULT FALSE,
  notes TEXT,
  status VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
\`\`\`

**audit_logs**
\`\`\`sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(255) NOT NULL,
  action VARCHAR(50) NOT NULL,
  actor VARCHAR(255) NOT NULL,
  at TIMESTAMP DEFAULT NOW(),
  diff JSONB,
  message TEXT
);
\`\`\`

**settings**
\`\`\`sql
CREATE TABLE settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_types TEXT[],
  dev_modes TEXT[],
  tags TEXT[],
  work_hours_per_day INTEGER DEFAULT 8,
  work_days_this_month TEXT[],
  updated_at TIMESTAMP DEFAULT NOW()
);
\`\`\`

#### 5.3.2 인덱스
\`\`\`sql
-- 성능 최적화를 위한 인덱스
CREATE INDEX idx_projects_company_id ON projects(company_id);
CREATE INDEX idx_projects_sales_owner_id ON projects(sales_owner_id);
CREATE INDEX idx_projects_pm_owner_id ON projects(pm_owner_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_work_items_project_id ON work_items(project_id);
CREATE INDEX idx_work_items_assignee_id ON work_items(assignee_id);
CREATE INDEX idx_time_entries_work_item_id ON time_entries(work_item_id);
CREATE INDEX idx_time_entries_assignee_id ON time_entries(assignee_id);
CREATE INDEX idx_time_entries_date ON time_entries(date);
CREATE INDEX idx_audit_logs_entity_type ON audit_logs(entity_type);
CREATE INDEX idx_audit_logs_at ON audit_logs(at DESC);
\`\`\`

#### 5.3.3 Row Level Security (RLS) 정책

\`\`\`sql
-- 사용자는 자신의 개인 작업만 조회 가능 (기본)
CREATE POLICY "Users can view their own work items"
  ON work_items FOR SELECT
  USING (assignee_id = auth.uid());

-- viewAllPersonalWork 권한이 있는 사용자는 모든 작업 조회 가능
CREATE POLICY "Users with permission can view all work items"
  ON work_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM people
      WHERE id = auth.uid()
      AND permissions->>'viewAllPersonalWork' = 'true'
    )
  );

-- accessProjectManagement 권한이 있는 사용자만 프로젝트 관리 가능
CREATE POLICY "Users with permission can manage projects"
  ON projects FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM people
      WHERE id = auth.uid()
      AND permissions->>'accessProjectManagement' = 'true'
    )
  );

-- 기타 엔티티별 RLS 정책 정의...
\`\`\`

---

## 6. 외부 시스템 연동

### 6.1 현재 연동

#### 6.1.1 Supabase
- **용도:** 데이터베이스, 인증
- **연동 방식:** @supabase/ssr 패키지
- **환경 변수:**
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`

### 6.2 향후 연동 예정

#### 6.2.1 세금계산서 발행 API
- **용도:** 자동 세금계산서 발행
- **연동 시점:** 입금 완료 시
- **필요 정보:**
  - 고객사 사업자등록번호
  - 계약 금액
  - 입금 정보

#### 6.2.2 Microsoft Word
- **용도:** 계약서 자동 생성
- **연동 방식:** Microsoft Graph API
- **기능:**
  - 계약서 템플릿 기반 문서 생성
  - 프로젝트 정보 자동 입력
  - 자동 저장 및 공유

#### 6.2.3 Microsoft Teams
- **용도:** 알림 및 협업
- **연동 방식:** Microsoft Graph API, Webhooks
- **기능:**
  - 프로젝트 생성/수정 알림
  - 작업 배정 알림
  - 입금 완료 알림
  - 마일스톤 도래 알림

---

## 7. 향후 확장 계획

### 7.1 세일즈 자동화

#### 7.1.1 계약서 자동 발송
- **기능:**
  - 계약서 템플릿 관리
  - 프로젝트 정보 기반 자동 생성
  - 이메일 자동 발송
  - 전자 서명 연동
- **구현 우선순위:** 높음

#### 7.1.2 견적서 자동 생성
- **기능:**
  - 견적서 템플릿 관리
  - 작업 항목 기반 자동 계산
  - PDF 생성 및 발송
- **구현 우선순위:** 중간

### 7.2 AI 자동화

#### 7.2.1 프로젝트 일정 예측
- **기능:**
  - 과거 프로젝트 데이터 학습
  - 유사 프로젝트 기반 일정 예측
  - 리스크 요인 분석
- **구현 우선순위:** 중간

#### 7.2.2 작업 자동 배정
- **기능:**
  - 인력 스킬 매칭
  - 업무 부하 분석
  - 최적 배정 추천
- **구현 우선순위:** 낮음

#### 7.2.3 비용 예측 및 최적화
- **기능:**
  - 프로젝트 비용 예측
  - 인력 배치 최적화
  - 수익성 분석
- **구현 우선순위:** 낮음

### 7.3 리포팅 및 분석

#### 7.3.1 대시보드 확장
- **기능:**
  - 커스터마이징 가능한 위젯
  - 실시간 차트 및 그래프
  - 드릴다운 분석
- **구현 우선순위:** 중간

#### 7.3.2 리포트 생성
- **기능:**
  - 월간/분기별/연간 리포트
  - 프로젝트별 수익성 분석
  - 인력별 생산성 분석
  - PDF/Excel 내보내기
- **구현 우선순위:** 중간

---

## 8. 개발 가이드라인

### 8.1 코딩 컨벤션

#### 8.1.1 TypeScript
- **엄격 모드 사용:** `strict: true`
- **명명 규칙:**
  - 컴포넌트: PascalCase (예: `ProjectDetailView`)
  - 함수/변수: camelCase (예: `handleSubmit`)
  - 상수: UPPER_SNAKE_CASE (예: `MAX_UPLOAD_SIZE`)
  - 타입/인터페이스: PascalCase (예: `Project`, `WorkItem`)
- **파일 명명:**
  - 컴포넌트: kebab-case (예: `project-detail-view.tsx`)
  - 유틸리티: kebab-case (예: `format-date.ts`)

#### 8.1.2 React 컴포넌트
- **함수형 컴포넌트 사용**
- **Hooks 사용:**
  - `useState`, `useEffect`, `useMemo`, `useCallback`
  - 커스텀 훅 작성 시 `use` 접두사 사용
- **Props 타입 정의:**
  \`\`\`typescript
  interface ProjectDetailViewProps {
    projectId: string
    onClose: () => void
  }
  \`\`\`

#### 8.1.3 스타일링
- **Tailwind CSS 사용**
- **shadcn/ui 컴포넌트 활용**
- **반응형 디자인:**
  - 모바일 우선 (mobile-first)
  - 브레이크포인트: `sm`, `md`, `lg`, `xl`, `2xl`

### 8.2 Git 워크플로우

#### 8.2.1 브랜치 전략
- **main:** 프로덕션 배포 브랜치
- **develop:** 개발 통합 브랜치
- **feature/*:** 기능 개발 브랜치
- **bugfix/*:** 버그 수정 브랜치
- **hotfix/*:** 긴급 수정 브랜치

#### 8.2.2 커밋 메시지
\`\`\`
<type>(<scope>): <subject>

<body>

<footer>
\`\`\`

**Type:**
- `feat`: 새로운 기능
- `fix`: 버그 수정
- `docs`: 문서 수정
- `style`: 코드 포맷팅
- `refactor`: 코드 리팩토링
- `test`: 테스트 코드
- `chore`: 빌드/설정 변경

**예시:**
\`\`\`
feat(project): Add project cost visualization

- Add ProjectCostVisualization component
- Display total contract amount
- Show expected vs actual cost comparison

Closes #123
\`\`\`

### 8.3 테스트 전략

#### 8.3.1 단위 테스트
- **도구:** Jest, React Testing Library
- **대상:**
  - 유틸리티 함수
  - 커스텀 훅
  - 비즈니스 로직

#### 8.3.2 통합 테스트
- **도구:** Playwright
- **대상:**
  - 주요 사용자 플로우
  - API 연동
  - 데이터베이스 연동

#### 8.3.3 E2E 테스트
- **도구:** Playwright
- **대상:**
  - 핵심 비즈니스 시나리오
  - 프로젝트 생성 → 작업 배정 → 완료
  - 고객사 등록 → 프로젝트 생성 → 입금 관리

### 8.4 배포 프로세스

#### 8.4.1 개발 환경
- **URL:** `https://dev-litmus-admin.vercel.app`
- **배포:** `develop` 브랜치 푸시 시 자동 배포
- **데이터베이스:** Supabase 개발 환경

#### 8.4.2 스테이징 환경
- **URL:** `https://staging-litmus-admin.vercel.app`
- **배포:** `staging` 브랜치 푸시 시 자동 배포
- **데이터베이스:** Supabase 스테이징 환경

#### 8.4.3 프로덕션 환경
- **URL:** `https://admin.litmus.co.kr`
- **배포:** `main` 브랜치 푸시 시 자동 배포
- **데이터베이스:** Supabase 프로덕션 환경
- **배포 전 체크리스트:**
  - [ ] 모든 테스트 통과
  - [ ] 코드 리뷰 완료
  - [ ] 데이터베이스 마이그레이션 확인
  - [ ] 환경 변수 설정 확인
  - [ ] 백업 완료

---

## 9. 운영 및 유지보수

### 9.1 모니터링

#### 9.1.1 성능 모니터링
- **도구:** Vercel Analytics
- **지표:**
  - 페이지 로드 시간
  - API 응답 시간
  - Core Web Vitals (LCP, FID, CLS)

#### 9.1.2 에러 모니터링
- **도구:** Sentry (향후 도입)
- **알림:**
  - 에러 발생 시 즉시 알림
  - 에러율 임계값 초과 시 알림

#### 9.1.3 사용자 행동 분석
- **도구:** Google Analytics (향후 도입)
- **분석 항목:**
  - 페이지 방문 통계
  - 사용자 플로우
  - 기능 사용률

### 9.2 백업 및 복구

#### 9.2.1 백업 정책
- **자동 백업:**
  - 일일 백업 (매일 02:00 KST)
  - 주간 백업 (매주 일요일 02:00 KST)
  - 월간 백업 (매월 1일 02:00 KST)
- **백업 보관:**
  - 일일 백업: 7일
  - 주간 백업: 4주
  - 월간 백업: 12개월
- **백업 위치:** Supabase 자동 백업 + AWS S3

#### 9.2.2 복구 절차
1. 백업 파일 확인
2. 복구 시점 결정
3. 데이터베이스 복구 실행
4. 데이터 무결성 검증
5. 서비스 재시작
6. 사용자 알림

### 9.3 보안 관리

#### 9.3.1 정기 보안 점검
- **주기:** 분기별
- **점검 항목:**
  - 의존성 취약점 검사 (npm audit)
  - 인증/권한 체계 검토
  - RLS 정책 검토
  - 환경 변수 보안 검토

#### 9.3.2 보안 업데이트
- **의존성 업데이트:**
  - 보안 패치: 즉시 적용
  - 마이너 업데이트: 월 1회
  - 메이저 업데이트: 분기별 검토

### 9.4 데이터 관리

#### 9.4.1 데이터 보관 정책
- **활성 데이터:** 무제한 보관
- **감사 로그:** 3년 보관
- **삭제된 데이터:** 30일 보관 (소프트 삭제)
- **개인정보:** 퇴사 후 1년 보관

#### 9.4.2 데이터 정리
- **주기:** 월 1회
- **대상:**
  - 30일 이상 경과한 소프트 삭제 데이터
  - 3년 이상 경과한 감사 로그
  - 임시 파일 및 캐시

---

## 10. 용어 정의

| 용어 | 영문 | 설명 |
|-----|------|------|
| 관리자 대시보드 | Manager Dashboard | 전체 시스템 현황을 한눈에 볼 수 있는 대시보드 |
| 프로젝트 | Project | 고객사와 계약한 개발 프로젝트 |
| 작업 | Task/WorkItem | 프로젝트 내 개별 작업 단위 |
| 고객사 | Client/Company | 프로젝트를 의뢰한 회사 |
| 인력 | Person/Workforce | 프로젝트에 투입되는 직원 |
| 계약 금액 | Contract Price | 프로젝트 계약 총액 |
| 마일스톤 | Milestone | 프로젝트 단계별 입금 시점 (선금/중도금/잔금) |
| 근무일 | Workday | 실제 근무하는 날 |
| 할당된 시간 | Assigned Time | 작업에 배정된 예상 시간 |
| 예상 소요 시간 | Estimated Duration | 작업 완료에 필요한 예상 시간 |
| 실제 소요 시간 | Actual Duration | 작업에 실제로 소요된 시간 |
| 비용 | Cost | 프로젝트 또는 작업에 소요된 비용 |
| 감사 로그 | Audit Log | 시스템 변경 이력 기록 |
| 권한 | Permission | 사용자가 접근할 수 있는 기능 범위 |
| RLS | Row Level Security | 행 단위 보안 정책 |

---

## 11. 부록

### 11.1 환경 변수 목록

\`\`\`env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000

# Vercel
VERCEL_URL=auto-generated
VERCEL_ENV=production|preview|development

# 향후 추가 예정
# Microsoft Graph API
MICROSOFT_CLIENT_ID=xxx
MICROSOFT_CLIENT_SECRET=xxx
MICROSOFT_TENANT_ID=xxx

# 세금계산서 API
TAX_INVOICE_API_KEY=xxx
TAX_INVOICE_API_URL=https://api.example.com
\`\`\`

### 11.2 참고 문서

- **Next.js 16 문서:** https://nextjs.org/docs
- **React 19 문서:** https://react.dev
- **Supabase 문서:** https://supabase.com/docs
- **shadcn/ui 문서:** https://ui.shadcn.com
- **Tailwind CSS 문서:** https://tailwindcss.com/docs

### 11.3 연락처

- **프로젝트 관리자:** [이름] ([이메일])
- **기술 리드:** [이름] ([이메일])
- **DevOps:** [이름] ([이메일])

---

**문서 이력**

| 버전 | 날짜 | 작성자 | 변경 내용 |
|-----|------|--------|----------|
| 1.0 | 2025-01-30 | v0 | 초안 작성 |

---

**문서 끝**
