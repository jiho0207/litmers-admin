# API Routes Permission Guide

이 문서는 API 라우트에 권한 체크를 추가하는 방법을 설명합니다.

## 권한 타입

다음 7가지 권한 타입이 정의되어 있습니다:

1. `viewAllPersonalWork` - 모두의 개인 작업 접근
2. `accessProjectManagement` - 프로젝트 관리 메뉴 접근
3. `viewProjectCosts` - 프로젝트 비용 확인
4. `accessCompanyManagement` - 고객사 관리 메뉴 접근
5. `accessPeopleManagement` - 인력 관리 메뉴 접근
6. `accessAdminDashboard` - 관리자 대시보드 접근
7. `accessSettings` - 설정 메뉴 접근

## 기본 사용법

### 1. Import

```typescript
import { 
  handleAuthorizationError, 
  requirePeopleManagementAccess,
  requireProjectManagementAccess,
  requireCompanyManagementAccess,
  requireAdminDashboardAccess,
  requireSettingsAccess
} from "@/lib/auth/permissions"
```

### 2. API Route에서 권한 체크

```typescript
export async function GET(request: NextRequest) {
  try {
    // 권한 체크 - 권한이 없으면 AuthorizationError throw
    const { session, personId } = await requirePeopleManagementAccess()
    
    // 권한이 있으면 계속 진행
    // ... API 로직 ...
    
    return NextResponse.json({ data: "..." })
  } catch (error) {
    // 권한 에러 처리
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    
    // 기타 에러 처리
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
```

## 권한 매핑 가이드

### Companies API
- **필요 권한:** `accessCompanyManagement`
- **사용 함수:** `requireCompanyManagementAccess()`
- **예시:** `/api/companies/*`

### Projects API
- **필요 권한:** `accessProjectManagement`
- **사용 함수:** `requireProjectManagementAccess()`
- **예시:** `/api/projects/*`

### Contracts API
- **필요 권한:** `accessProjectManagement` 또는 `accessCompanyManagement`
- **사용 함수:** `requireProjectManagementAccess()` 또는 `requireAnyPermission()`
- **예시:** `/api/contracts/*`

### People API
- **필요 권한:** `accessPeopleManagement`
- **사용 함수:** `requirePeopleManagementAccess()`
- **예시:** `/api/people/*`, `/api/approvals/*`

### Settings API
- **필요 권한:** `accessSettings`
- **사용 함수:** `requireSettingsAccess()`
- **예시:** `/api/settings/*`

### Dashboard API
- **필요 권한:** `accessAdminDashboard`
- **사용 함수:** `requireAdminDashboardAccess()`
- **예시:** `/api/dashboard/*`

## 고급 사용법

### 여러 권한 중 하나만 필요할 때

```typescript
import { requireAnyPermission } from "@/lib/auth/permissions"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createScopedServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    
    if (!session) {
      throw new AuthorizationError("Unauthorized", 401)
    }
    
    // accessProjectManagement 또는 accessCompanyManagement 중 하나만 있으면 통과
    const { session: validatedSession } = await requireAnyPermission(session, [
      "accessProjectManagement",
      "accessCompanyManagement"
    ])
    
    // ... API 로직 ...
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    // ...
  }
}
```

### 여러 권한이 모두 필요할 때

```typescript
import { requireAllPermissions } from "@/lib/auth/permissions"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createScopedServerClient()
    const { data: { session } } = await supabase.auth.getSession()
    
    if (!session) {
      throw new AuthorizationError("Unauthorized", 401)
    }
    
    // accessProjectManagement와 viewProjectCosts 모두 필요
    const { session: validatedSession } = await requireAllPermissions(session, [
      "accessProjectManagement",
      "viewProjectCosts"
    ])
    
    // ... API 로직 ...
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    // ...
  }
}
```

## 에러 처리

`handleAuthorizationError()` 함수는 `AuthorizationError`를 자동으로 처리하여 적절한 HTTP 응답을 반환합니다:

- **401 Unauthorized**: 세션이 없거나 인증 실패
- **403 Forbidden**: 권한이 없음

```typescript
catch (error) {
  const handled = handleAuthorizationError(error)
  if (handled) return handled  // AuthorizationError인 경우 여기서 처리됨
  
  // 다른 에러는 별도 처리
  console.error("Unexpected error:", error)
  return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
}
```

## 현재 구현된 API Routes

### `/api/approvals/*`
- **권한:** `accessPeopleManagement`
- **함수:** `requirePeopleManagementAccess()`
- **파일:**
  - `app/api/approvals/approve/route.ts`
  - `app/api/approvals/reject/route.ts`
  - `app/api/approvals/[id]/user/route.ts`

### `/api/openapi.json`
- **권한:** 없음 (공개 엔드포인트)
- **파일:** `app/api/openapi.json/route.ts`

## 향후 추가 예정

다음 API 라우트들은 Task 7-14에서 구현될 예정이며, 각각 적절한 권한 체크가 추가됩니다:

- `/api/companies/*` - `requireCompanyManagementAccess()`
- `/api/projects/*` - `requireProjectManagementAccess()`
- `/api/contracts/*` - `requireProjectManagementAccess()` 또는 `requireCompanyManagementAccess()`
- `/api/settings/*` - `requireSettingsAccess()`
- `/api/dashboard/*` - `requireAdminDashboardAccess()`

