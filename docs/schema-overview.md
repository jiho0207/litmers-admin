# Database Schema Overview (Snapshot: 2025-11-02)

이 문서는 Supabase 프로젝트(`pjvcfvucruqzorpqknrj`)의 `public` 스키마를 요약합니다. 2025-11-02에 `supabase db dump --schema public --file supabase/schema/20251102_live_snapshot.sql` 명령으로 덤프한 상태를 기준으로 작성했습니다.

## 1. 스키마 스냅샷을 다시 받는 법

1. Docker Desktop을 실행합니다.
2. Supabase CLI로 로그인합니다.
   ```bash
   supabase login --token <your-access-token>
   supabase link --project-ref pjvcfvucruqzorpqknrj
   ```
3. 데이터베이스 비밀번호를 환경 변수로 설정합니다.
   ```bash
   export PGPASSWORD="<database-password>"
   ```
4. 최신 스냅샷을 덤프합니다.
   ```bash
   supabase db dump --schema public --file supabase/schema/$(date +%Y%m%d)_live_snapshot.sql
   ```
5. `docs/schema-overview.md` 파일의 제목 날짜를 새 스냅샷에 맞춰 업데이트합니다.

## 2. 정의되어 있는 enum 타입

| 타입 | 값 |
|------|----|
| `audit_action` | `CREATE`, `UPDATE`, `DELETE` |
| `audit_entity` | `Company`, `Person`, `Contract`, `Project`, `WorkItem`, `Milestone`, `Setting` |
| `contract_kind` | `구독제`, `턴키`, `유지보수`, `POC` |
| `contract_type` | `정규직`, `계약직`, `프리랜서` |
| `milestone_kind` | `선금`, `중도금`, `잔금` |
| `person_role` | `PM`, `Designer`, `Dev`, `No-code`, `QA`, `Sales` |
| `project_status` | `계획`, `진행`, `완료`, `보류` |
| `work_role` | `PM`, `Designer`, `Dev`, `No-code`, `QA` |

## 3. 핵심 테이블 요약

### 3.1 `audit_logs`
- **용도**: 주요 엔티티 변경 이력 저장.
- **중요 컬럼**: `entity_type`, `entity_id`, `action`, `actor`, `at`, `diff`.

### 3.2 `companies`
- **용도**: 고객사 정보.
- **연관**: `company_contacts`, `contracts`가 참조.

### 3.3 `company_contacts`
- **용도**: 회사별 담당자 정보.
- **연관**: `company_id`가 `companies.id`를 참조. 삭제 시 연락처도 같이 삭제(CASCADE).

### 3.4 `contracts`
- **용도**: 계약 정보(금액, 일정, 담당자 등).
- **연관**: `company_id`, `sales_owner_id`, `pm_owner_id`, `milestones`, `projects`.
- **특이사항**: 금액(`amount`)과 다수의 텍스트 배열(`project_types`, `dev_modes`).

### 3.5 `milestones`
- **용도**: 계약 내 마일스톤(선금/중도금/잔금 등) 관리.
- **연관**: `contract_id`가 `contracts.id`를 참조. 계약 삭제 시 마일스톤도 삭제(CASCADE).

### 3.6 `people`
- **용도**: 사내 인력/파트너 정보.
- **연관**: `contracts`(`sales_owner`, `pm_owner`)와 `work_items`에서 참조.

### 3.7 `projects`
- **용도**: 계약에 속한 프로젝트(상태 포함).
- **연관**: `contract_id`가 `contracts.id`를 참조. 삭제 시 연관 `work_items`도 삭제.

### 3.8 `work_items`
- **용도**: 프로젝트별 투입 인력과 일정.
- **연관**: `project_id`(`projects.id`), `assignee_id`(`people.id`).

### 3.9 `settings`
- **용도**: 프론트엔드 선택 옵션(프로젝트 유형, 개발 방식 등) 저장.

### 3.10 `person_permissions`
- **용도**: 각 사람(`people.id`)의 기능별 접근 권한을 토글 방식으로 저장.
- **주요 컬럼**:
  - `personal_work_access`: 다른 사람의 개인 작업을 볼 수 있는지 여부 (기본 `true`).
  - `project_menu_access`: 프로젝트 관리 메뉴 접근 허용 여부.
  - `project_cost_access`: 프로젝트 상세 페이지에서 비용/정산 영역 노출 여부.
  - `client_menu_access`, `workforce_menu_access`, `manager_dashboard_access`, `settings_menu_access`: 각각 고객사/인력/관리자 대시보드/설정 메뉴 노출 여부.
- **초기 값**: 마이그레이션에서 모든 사람에게 기본 행을 생성합니다. `PM` 역할은 전부 `true`, 그 외 역할은 `personal_work_access`만 `true`로 설정됩니다.
- **트리거**: `set_timestamp_person_permissions` 트리거가 `updated_at`을 자동으로 갱신합니다.

## 4. 인덱스와 트리거
- 모든 주요 테이블에 `updated_at` 컬럼을 자동 갱신하는 `set_updated_at` 트리거가 설정되어 있습니다.
- 조회 성능을 위해 `contracts`(회사, 날짜, 담당자), `milestones`, `people`, `projects`, `work_items` 등에 인덱스가 구성되어 있습니다.

## 5. 권한/보안 상태
- 덤프 파일 기준으로 Row Level Security(RLS)는 **활성화되어 있지 않습니다**.
- `anon`, `authenticated`, `service_role` 역할 모두 각 테이블에 대해 `GRANT ALL` 권한이 부여되어 있습니다.
- 향후에는 RLS를 활성화하고, 역할별 정책을 정의해야 합니다.

## 6. 스키마와 현재 설계 목표 간 차이점
- 우리가 계획한 `users`, `tasks`, `payments` 테이블과는 다른 구조(이미 `people`, `work_items`, `milestones` 등을 사용 중).
- 새로 추가한 `person_permissions` 테이블은 기능별 권한 토글을 저장하며, 향후 UI에서 메뉴 노출/비용 패널 제어 등에 사용됩니다.
- Materialized View나 KPI용 뷰는 존재하지 않습니다.
- RLS가 비활성화되어 있어 인증/권한 분리가 필요합니다.

## 7. 앞으로의 작업 체크포인트 (Step 2 결과)
- [ ] 기존 테이블 구조를 기준으로 서비스 로직을 정리하거나, 필요한 경우 마이그레이션으로 신규 테이블 추가.
- [ ] RLS 정책 설계 및 적용 (admin/manager/member 등 기존 역할과 매핑 필요).
- [ ] KPI 계산용 materialized view 설계 후 생성.
- [x] Supabase 스키마 문서와 README를 최신화하여 팀원이 쉽게 따라올 수 있도록 정리.
- [ ] 이후 스키마 변경 시 `supabase db diff --schema public --file supabase/migrations/<timestamp>_<change>.sql` 명령으로 새 마이그레이션 파일을 생성하고, 현재 스냅샷과 함께 버전 관리합니다. (기존 placeholder 마이그레이션과 시드 스크립트는 제거되었습니다.)
- [ ] 필요한 경우 새로운 시드 스크립트를 실제 테이블 구조에 맞추어 작성합니다.

이 문서는 Step 2에서 스키마를 이해하기 위한 기초 자료이며, 이후 마이그레이션을 작성하거나 API 설계를 진행할 때 참고하세요.

