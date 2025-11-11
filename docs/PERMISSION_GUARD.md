# PermissionGuard 컴포넌트 사용 가이드

이 문서는 UI 요소를 권한 기반으로 보호하는 `PermissionGuard` 컴포넌트 사용법을 설명합니다.

## 기본 사용법

### 단일 권한 체크

```tsx
import { PermissionGuard } from "@/components/auth/permission-guard"

function MyComponent() {
  return (
    <PermissionGuard permission="accessProjectManagement">
      <ProjectManagementButton />
    </PermissionGuard>
  )
}
```

### Fallback UI 제공

권한이 없을 때 대체 UI를 표시할 수 있습니다:

```tsx
<PermissionGuard 
  permission="accessAdminDashboard"
  fallback={<p>관리자 권한이 필요합니다.</p>}
>
  <AdminDashboard />
</PermissionGuard>
```

### 로딩 상태 처리

```tsx
<PermissionGuard 
  permission="accessSettings"
  showLoading={true}
  loadingComponent={<Spinner />}
>
  <SettingsPanel />
</PermissionGuard>
```

## 여러 권한 체크

### 모든 권한이 필요할 때 (AND)

```tsx
import { MultiplePermissionGuard } from "@/components/auth/permission-guard"

<MultiplePermissionGuard 
  permissions={["accessProjectManagement", "viewProjectCosts"]}
  mode="all"
>
  <ProjectCostDetails />
</MultiplePermissionGuard>
```

### 하나의 권한만 필요할 때 (OR)

```tsx
<MultiplePermissionGuard 
  permissions={["accessProjectManagement", "accessCompanyManagement"]}
  mode="any"
>
  <SharedActionButton />
</MultiplePermissionGuard>
```

## 전용 Guard 컴포넌트

각 권한 타입별로 전용 Guard 컴포넌트가 제공됩니다:

```tsx
import {
  PeopleManagementGuard,
  ProjectManagementGuard,
  CompanyManagementGuard,
  AdminDashboardGuard,
  SettingsGuard,
  ProjectCostsGuard,
  PersonalWorkAccessGuard,
} from "@/components/auth/permission-guard"

// 인력 관리 권한
<PeopleManagementGuard>
  <PeopleManagementButton />
</PeopleManagementGuard>

// 프로젝트 관리 권한
<ProjectManagementGuard>
  <ProjectList />
</ProjectManagementGuard>

// 고객사 관리 권한
<CompanyManagementGuard>
  <CompanyList />
</CompanyManagementGuard>

// 관리자 대시보드 권한
<AdminDashboardGuard>
  <Dashboard />
</AdminDashboardGuard>

// 설정 권한
<SettingsGuard>
  <SettingsPage />
</SettingsGuard>

// 프로젝트 비용 확인 권한
<ProjectCostsGuard>
  <CostDetails />
</ProjectCostsGuard>

// 모든 개인 작업 접근 권한
<PersonalWorkAccessGuard>
  <AllPersonalWorkList />
</PersonalWorkAccessGuard>
```

## Hooks 직접 사용

컴포넌트가 아닌 로직에서 권한을 체크해야 할 때:

### 단일 권한 체크

```tsx
import { usePermission } from "@/lib/hooks/use-permissions"

function MyComponent() {
  const { loading, allowed, error } = usePermission("accessProjectManagement")

  if (loading) return <Spinner />
  if (error) return <Error message={error} />
  if (!allowed) return <AccessDenied />

  return <ProjectManagementContent />
}
```

### 여러 권한 체크

```tsx
import { usePermissions } from "@/lib/hooks/use-permissions"

function MyComponent() {
  const { loading, permissions, error } = usePermissions([
    "accessProjectManagement",
    "viewProjectCosts",
  ])

  if (loading) return <Spinner />
  if (error) return <Error message={error} />

  const canViewCosts = permissions.viewProjectCosts
  const canManageProjects = permissions.accessProjectManagement

  return (
    <div>
      {canManageProjects && <ProjectList />}
      {canViewCosts && <CostDetails />}
    </div>
  )
}
```

## 실제 사용 예시

### 네비게이션 메뉴

```tsx
import { PeopleManagementGuard } from "@/components/auth/permission-guard"

<nav>
  <PeopleManagementGuard>
    <NavItem href="/people">인력 관리</NavItem>
  </PeopleManagementGuard>
  
  <ProjectManagementGuard>
    <NavItem href="/projects">프로젝트 관리</NavItem>
  </ProjectManagementGuard>
</nav>
```

### 버튼 표시/숨김

```tsx
<PermissionGuard 
  permission="accessPeopleManagement"
  fallback={null} // 권한이 없으면 아무것도 표시하지 않음
>
  <Button onClick={handleAddPerson}>인력 추가</Button>
</PermissionGuard>
```

### 조건부 렌더링

```tsx
function ProjectDetails({ project }) {
  return (
    <div>
      <h1>{project.name}</h1>
      
      {/* 프로젝트 관리 권한이 있으면 편집 버튼 표시 */}
      <ProjectManagementGuard>
        <Button onClick={handleEdit}>편집</Button>
      </ProjectManagementGuard>
      
      {/* 비용 확인 권한이 있으면 비용 정보 표시 */}
      <ProjectCostsGuard>
        <CostSection project={project} />
      </ProjectCostsGuard>
    </div>
  )
}
```

### 복합 권한 체크

```tsx
// 프로젝트 관리 권한과 비용 확인 권한이 모두 있어야 비용 상세 정보 표시
<MultiplePermissionGuard 
  permissions={["accessProjectManagement", "viewProjectCosts"]}
  mode="all"
>
  <DetailedCostBreakdown />
</MultiplePermissionGuard>
```

## 성능 고려사항

1. **여러 권한 체크**: `usePermissions` hook은 한 번의 쿼리로 여러 권한을 가져옵니다.
2. **캐싱**: 권한 정보는 세션이 변경될 때만 다시 조회됩니다.
3. **로딩 상태**: `showLoading={false}`로 설정하면 로딩 중에도 fallback을 표시할 수 있습니다.

## 에러 처리

권한 체크 중 에러가 발생하면:
- `PermissionGuard`는 자동으로 fallback UI를 표시합니다.
- 콘솔에 경고 메시지가 출력됩니다.
- 사용자에게는 에러 메시지가 표시되지 않습니다 (보안상의 이유).

## 주의사항

1. **클라이언트 사이드 보호**: `PermissionGuard`는 클라이언트 사이드 보호만 제공합니다. 실제 데이터 보호는 API 라우트에서 권한 체크를 해야 합니다.
2. **서버 사이드 렌더링**: SSR에서는 권한 체크가 완료되기 전까지 로딩 상태가 표시될 수 있습니다.
3. **권한 변경**: 권한이 변경되면 페이지를 새로고침해야 반영됩니다 (실시간 업데이트는 향후 구현 예정).

