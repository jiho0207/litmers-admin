# API Plan & Endpoint Checklist

이 문서는 **Step 3** 작업으로, 앞으로 구현할 API를 전체적으로 조망하고 순서를 정리하기 위한 "길 안내서"입니다. 웹 개발을 처음 접하는 사람도 이해할 수 있도록, 각 API가 어떤 문제를 해결하는지와 어떤 데이터를 주고받는지 쉬운 말로 설명합니다.

## 1. API 표면(Surface) 한눈에 보기

| 구분 | 사용하는 기술 | 용도 | 비고 |
|------|----------------|------|------|
| **Next.js 내부 API** | `app/api/**` (Route Handler) | 관리용/내부용 기능. 로그인한 사용자가 브라우저에서 호출. | Supabase 서버 클라이언트 사용, 세션 기반 권한 체크. |
| **Supabase Edge Functions** | `supabase/functions/**` | 외부 서비스(Webhook), 공개용 가벼운 데이터 제공, Cron 작업. | Supabase Admin 키 사용. 배포 후 URL/크론 스케줄 설정 필요. |
| **Scheduled Jobs (Cron)** | Edge Function + Supabase Dashboard | 정해진 시간마다 반복 실행(예: KPI 재계산). | `supabase functions deploy` 후 대시보드에서 예약. |

> **Tip**: 모든 비즈니스 로직은 앞으로 `lib/services/**` 같은 서비스 계층에서 처리하고, 위 표의 각 Surface는 "누가 언제 호출하는지"에만 집중합니다.

## 2. 공통 규칙 & 용어

1. **역할(Role)**: 기본적으로 `admin`, `manager`, `member` 를 사용합니다. 실제 DB에는 아직 RLS가 없으니, API에서 직접 확인한 뒤 정책을 옮겨갈 예정입니다.
2. **요청(Request)**: 무엇을 보내야 하는지 자연어로 설명하고, 필요하면 JSON 예시를 함께 적습니다.
3. **응답(Response)**: 어떤 데이터를 돌려주는지와 성공 코드(200/201 등), 오류 상황을 적습니다.
4. **서비스 함수**: 각 엔드포인트는 `lib/services/<resource>.ts` 안의 함수를 호출하도록 설계합니다. UI는 서비스 결과만 가져다 씁니다.
5. **검증(Validation)**: 입력값은 모두 Zod 스키마(`lib/validation/**`)로 검증합니다. 같은 스키마를 Next.js API, Edge Function, 테스트에서 공유합니다.

## 3. Next.js 내부 API (app/api)

### 3.1 Companies & Contacts

> ✅ 2025-11-02 기준: 목록, 생성, 상세, 수정, 삭제, 연락처 하위 라우트까지 구현 완료. Swagger(`/api-docs`)와 REST Client(`docs/api-tests/companies.http`)로 바로 테스트 가능.

| Endpoint | Method | 설명 | 요청 | 응답 | 권한 |
|----------|--------|------|------|------|------|
| `/api/companies` | `GET` | 회사 목록 검색. 이름, 담당자, 계약 상태 등 필터링. | `?search=키워드&limit=20` | 회사 배열 + 페이지 정보. | `manager` 이상. `member`는 자신이 속한 회사만 (추후 RLS 적용). |
| `/api/companies` | `POST` | 새 회사를 등록. | `{ name, notes? }` | 생성된 회사 객체(201). | `manager` 이상 |
| `/api/companies/:id` | `GET` | 단일 회사 상세 + 연락처. | URL 파라미터 | 회사, 연락처, 관련 계약 목록. | `manager` 이상, `member`는 자신의 회사만 |
| `/api/companies/:id` | `PUT` | 회사 정보 수정. | `{ name?, notes? }` | 수정된 회사 | `manager` 이상 |
| `/api/companies/:id` | `DELETE` | 회사 삭제(연락처, 계약 주의). | URL 파라미터 | 성공 메시지 | `admin` |
| `/api/companies/:id/contacts` | `POST` | 회사 담당자 추가. | `{ name, phone?, email?, isPrimary? }` | 생성된 연락처 | `manager` 이상 |
| `/api/companies/:id/contacts/:contactId` | `PUT` | 연락처 정보 수정. | 필드 동일 | 수정된 연락처 | `manager` 이상 |
| `/api/companies/:id/contacts/:contactId` | `DELETE` | 연락처 삭제. | URL 파라미터 | 성공 메시지 | `manager` 이상 |

### 3.2 People (인력/파트너)

> ✅ `/api/people` 목록/생성, `/api/people/:id` 조회/수정/비활성화, `/api/people/:id/permissions` 권한 토글 API 구현 완료. 응답에는 `person_permissions` 토글이 포함됩니다.

| Endpoint | Method | 설명 | 요청 | 응답 | 권한 |
|----------|--------|------|------|------|------|
| `/api/people` | `GET` | 인력 목록 (역할, 활성여부, 검색 필터). | `?role=Dev&active=true` | People + permissions 배열 | `manager` 이상. `member`는 자기 정보만. |
| `/api/people` | `POST` | 새 인력 등록. | `{ name, role, contractType, annualSalary?, skillStacks?, active? }` | 생성된 인력(permissions 포함) | `manager` 이상 |
| `/api/people/:id` | `GET` | 특정 인력 상세 + 권한. | URL 파라미터 | Person + permissions | `manager` 이상, 본인은 본인 정보 열람. |
| `/api/people/:id` | `PUT` | 인력 정보 수정. | 일부 필드 | 수정된 인력 + permissions | `manager` 이상 |
| `/api/people/:id` | `DELETE` | 인력 비활성 처리. | URL 파라미터 | 성공 메시지 | `admin` |
| `/api/people/:id/permissions` | `PUT` | 권한 토글 업데이트. | `{ personalWorkAccess?, ... }` | 갱신된 permissions | `manager` 이상 |

### 3.3 Contracts & Milestones

> ✅ `/api/contracts` 전체 CRUD와 마일스톤 하위 라우트를 구현했습니다. 응답에는 회사/담당자 요약과 마일스톤/프로젝트 정보가 포함됩니다.

| Endpoint | Method | 설명 | 요청 | 응답 | 권한 |
|----------|--------|------|------|------|------|
| `/api/contracts` | `GET` | 계약 목록. 회사, 담당자, 상태, 기간 필터. | `?companyId=...&status=...` | Contracts 배열 (company, owners 포함) | `manager` 이상 |
| `/api/contracts` | `POST` | 새 계약 생성. | `{ companyId, projectName, contractType, amount, dates..., pmOwnerId?, salesOwnerId?, projectTypes[], devModes[] }` | 생성된 계약 | `manager` 이상 |
| `/api/contracts/:id` | `GET` | 계약 상세 + 마일스톤 + 프로젝트. | URL 파라미터 | 계약, 연관 데이터 | `manager` 이상 |
| `/api/contracts/:id` | `PUT` | 계약 정보 업데이트. | 일부 필드 | 수정된 계약 | `manager` 이상 |
| `/api/contracts/:id` | `DELETE` | 계약 삭제(연관 데이터 주의). | URL 파라미터 | 성공 메시지 | `admin` |
| `/api/contracts/:id/milestones` | `POST` | 마일스톤 추가. | `{ kind, dueDate, amount, memo? }` | 생성된 마일스톤 | `manager` 이상 |
| `/api/contracts/:id/milestones/:milestoneId` | `PUT` | 마일스톤 수정(금액, ‘paid’ 처리). | 필드 동일 | 수정된 마일스톤 | `manager` 이상 |
| `/api/contracts/:id/milestones/:milestoneId` | `DELETE` | 마일스톤 삭제. | URL 파라미터 | 성공 메시지 | `manager` 이상 |

### 3.4 Projects & Work Items

| Endpoint | Method | 설명 | 요청 | 응답 | 권한 |
|----------|--------|------|------|------|------|
| `/api/projects` | `GET` | 프로젝트 목록 (상태/계약/담당자 필터). | `?status=진행` | Projects 배열 + 계약/작업 인원 요약 | `manager` 이상, `member`는 본인 배정된 프로젝트만 |
| `/api/projects` | `POST` | 새 프로젝트 생성. | `{ contractId, name, status? }` | 생성된 프로젝트 | `manager` 이상 |
| `/api/projects/:id` | `GET` | 프로젝트 상세 + work_items. | URL 파라미터 | 프로젝트, 작업 배정 목록 | `manager` 이상, 관련 멤버에 한해 열람 허용 |
| `/api/projects/:id` | `PUT` | 프로젝트 정보 수정(상태 변경 등). | `{ name?, status? }` | 수정된 프로젝트 | `manager` 이상 |
| `/api/projects/:id` | `DELETE` | 프로젝트 삭제. | URL 파라미터 | 성공 메시지 | `admin` |
| `/api/projects/:id/work-items` | `POST` | 프로젝트에 인력 배정. | `{ assigneeId, role, title, dates?, workloadPct? }` | 생성된 work item | `manager` 이상 |
| `/api/projects/:id/work-items/:workItemId` | `PUT` | 배정 정보 수정(기간, 역할, 메모). | 필드 동일 | 수정된 work item | `manager` 이상 |
| `/api/projects/:id/work-items/:workItemId` | `DELETE` | 배정 해제. | URL 파라미터 | 성공 메시지 | `manager` 이상 |

### 3.5 Settings & Meta

> ✅ `/api/settings`(조회/수정)와 `/api/audit-logs`(필터링 조회) API를 구현했습니다. Settings는 프로젝트 유형/개발 방식/태그 배열을 관리하고, Audit 로그는 엔티티/액션별로 필터링 가능합니다.

| Endpoint | Method | 설명 | 요청 | 응답 | 권한 |
|----------|--------|------|------|------|------|
| `/api/settings` | `GET` | 드롭다운 옵션(프로젝트 유형 등) 조회. | 없음 | Settings 레코드 | `member` 이상 |
| `/api/settings` | `PUT` | 옵션 값 업데이트. | `{ projectTypes?, devModes?, tags? }` | 수정된 Settings | `admin` |
| `/api/audit-logs` | `GET` | 주요 액션 로그 조회. | `?entityType=Project&limit=50` | Audit 로그 배열 | `admin` |

### 3.6 Authentication Helpers

> ✅ `/api/auth/profile` 구현 완료 (Bearer 토큰 또는 Supabase 세션 쿠키로 호출).

| Endpoint | Method | 설명 | 요청 | 응답 | 권한 |
|----------|--------|------|------|------|------|
| `/api/auth/profile` | `GET` | 로그인 사용자의 프로필/권한 확인. | 세션 쿠키 | `{ id, role, metadata }` | 로그인 필요 |
| `/api/auth/impersonate` (선택) | `POST` | 관리자가 다른 역할로 조회 테스트. | `{ userId }` | 임시 토큰/세션 | `admin` 전용 (미구현 시 제거) |

## 4. Edge Functions (supabase/functions)

Edge Function은 서버리스 함수로, Next.js 서버와 분리되어 실행됩니다. Admin 키를 사용하므로 입력 검증을 철저히 하고, 실패 시 로깅을 남겨야 합니다.

| Function | 트리거 | 설명 | 요청/입력 | 응답 | 비고 |
|----------|---------|------|-----------|------|------|
| `payments-webhook` | 외부 결제 서비스 Webhook | 결제 승인/취소 이벤트 수신 → `contracts`, `milestones` 업데이트. | 서비스별 JSON Payload | `200 OK` 또는 오류 | 서명 검증, 중복 처리 필요 |
| `email-status-webhook` | 이메일 발송 서비스 | 발송/반송 상태 수신 → Audit 로그 남김. | 서비스별 JSON | `200 OK` | 실패 로그는 Supabase Logflare 혹은 Slack 알림 |
| `public-project-stats` | GET (익명 공개) | 전체 프로젝트 진행 현황 요약(비식별 정보). | 쿼리 없음 | `{ total, active, onboarding }` | RLS 대신 읽기 전용 뷰 사용 |
| `refresh-kpis` | Cron (매일 새벽) | Materialized View 리프레시, 오래된 work item 정리. | 내부 호출 | 로그만 출력 | Supabase Dashboard에서 스케줄 등록 |

## 5. Scheduled Jobs

1. **KPI Refresh**: `refresh-kpis` Edge Function을 매일 03:00 UTC에 실행. Materialized View를 새로고침하고, 작업 로그를 남깁니다.
2. **Stale Task Archive (선택)**: 일정 기간 미완료 Work Item을 자동으로 상태 변경하거나 알림을 전송하는 추가 Function.

## 6. 구현 순서 제안 (권장)

1. **Auth & Profile API**부터 구현하여 UI에서 현재 사용자 정보를 안정적으로 가져올 수 있도록 합니다.
2. `companies` → `contracts` → `projects` 순으로 핵심 CRUD를 완성합니다. 각 단계에서 서비스 계층(`lib/services/**`)을 도입하고 테스트 케이스를 작성합니다.
3. `people`과 `work-items` API로 리소스 연결 관계를 다룹니다.
4. `settings`, `audit-logs` 같은 보조 기능을 추가해 관리 도구를 완성합니다.
5. 마지막으로 Edge Functions와 Cron Job을 연결해 외부 연동 및 자동화를 구성합니다.

각 단계를 마칠 때마다 `docs/api-plan.md`를 업데이트하여 완료된 항목에 체크(✅)를 표시하거나, 스펙이 변경되면 해당 부분을 수정하세요. 이렇게 하면 팀 전체가 동일한 "지도"를 공유하면서 기능을 확장할 수 있습니다.

