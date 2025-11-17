# Task 10: Work Item and Task Management - Test Plan

## 진행상황 요약

### 완료된 Subtasks ✅
- **10.1**: Work Item Database Schema and CRUD Operations ✅
  - Repository 함수 구현 완료
  - API 엔드포인트 생성 완료 (`/api/work-items`)
  - Swagger API 문서화 완료
- **10.2**: Assignment Workflow with Workload Validation ✅
  - 작업량 검증 로직 구현 완료 (최대 100%)
  - Repository 레벨에서 검증 수행
- **10.3**: Actual Hours Recording System ✅
  - Time entries 시스템 구현 완료

### 진행 중/대기 중 Subtasks ⏳
- **10.4**: Work Item Templates and Bulk Operations (Pending)
- **10.5**: Gantt Chart Visualization Component (Pending)

---

## 테스트 계획

### 1. API 엔드포인트 테스트

#### 1.1 GET /api/work-items
**테스트 케이스:**
- ✅ `?projectId={uuid}` 파라미터로 프로젝트별 작업 항목 조회
- ✅ `?assigneeId={uuid}` 파라미터로 담당자별 작업 항목 조회
- ✅ 두 파라미터 모두 제공 시 두 조건 모두 만족하는 항목 조회
- ✅ 파라미터 없이 요청 시 400 에러 반환
- ✅ 권한 없는 사용자 요청 시 403 에러 반환
- ✅ 인증되지 않은 요청 시 401 에러 반환

**테스트 방법:**
```bash
# 프로젝트별 조회
curl -X GET "http://localhost:3000/api/work-items?projectId={project-id}" \
  -H "Authorization: Bearer {token}"

# 담당자별 조회
curl -X GET "http://localhost:3000/api/work-items?assigneeId={person-id}" \
  -H "Authorization: Bearer {token}"
```

#### 1.2 POST /api/work-items
**테스트 케이스:**
- ✅ 유효한 데이터로 작업 항목 생성
- ✅ 필수 필드 누락 시 400 에러
- ✅ 작업량 100% 초과 시 400 에러 (기존 작업과 합산)
- ✅ 날짜 범위 검증 (start < end)
- ✅ 작업량 범위 검증 (0-100)
- ✅ 권한 검증 (403)

**테스트 데이터:**
```json
{
  "projectId": "valid-project-uuid",
  "assigneeId": "valid-person-uuid",
  "role": "Dev",
  "title": "API 개발",
  "start": "2025-01-01",
  "end": "2025-01-31",
  "workloadPct": 50,
  "status": "예정됨"
}
```

#### 1.3 PUT /api/work-items/{id}
**테스트 케이스:**
- ✅ 유효한 업데이트 요청
- ✅ 작업량 업데이트 시 100% 초과 검증
- ✅ 존재하지 않는 ID로 요청 시 404 에러
- ✅ 부분 업데이트 (일부 필드만 변경)
- ✅ 날짜 변경 시 기존 작업과의 충돌 검증

#### 1.4 DELETE /api/work-items/{id}
**테스트 케이스:**
- ✅ 존재하는 작업 항목 삭제
- ✅ 존재하지 않는 ID로 요청 시 404 에러
- ✅ 권한 검증

---

### 2. 작업량 검증 테스트

#### 2.1 작업량 100% 초과 방지
**시나리오:**
1. Person A에게 2025-01-01 ~ 2025-01-31 기간에 60% 작업량 할당
2. 동일 기간에 Person A에게 50% 작업량 할당 시도
3. **예상 결과**: 400 에러 (총 110% 초과)

**테스트 케이스:**
- ✅ 동일 기간 완전 겹침
- ✅ 부분 겹침 (시작일/종료일 일부 겹침)
- ✅ 기간 확장으로 인한 초과
- ✅ 작업량 증가로 인한 초과
- ✅ 상태가 "완료됨"인 작업은 작업량 계산에서 제외

---

### 3. UI 통합 테스트

#### 3.1 WorkItemDialog 컴포넌트
**테스트 케이스:**
- ✅ 새 작업 항목 생성 폼 표시
- ✅ 기존 작업 항목 수정 폼 표시
- ✅ 필수 필드 검증 (담당자, 제목, 날짜, 작업량)
- ✅ 작업량 100% 초과 시 에러 메시지 표시
- ✅ 날짜 범위 검증 (시작일 < 종료일)
- ✅ 폼 제출 시 API 호출 및 성공/실패 처리

#### 3.2 Project Detail View
**테스트 케이스:**
- ✅ 프로젝트별 작업 항목 목록 표시
- ✅ 작업 항목 추가 버튼 동작
- ✅ 작업 항목 편집 버튼 동작
- ✅ 작업 항목 삭제 버튼 동작
- ✅ 작업 항목 상태 변경 (예정됨 → 진행중 → 완료됨)
- ✅ 작업 항목 목록 실시간 업데이트 (React Query)

---

### 4. 데이터베이스 테스트

#### 4.1 RLS (Row Level Security) 정책
**테스트 케이스:**
- ✅ 인증된 사용자는 자신의 프로젝트 작업 항목 조회 가능
- ✅ 프로젝트 관리 권한이 있는 사용자는 모든 작업 항목 조회 가능
- ✅ 권한 없는 사용자는 작업 항목 조회 불가

#### 4.2 데이터 무결성
**테스트 케이스:**
- ✅ 프로젝트 삭제 시 관련 작업 항목도 삭제 (CASCADE)
- ✅ 담당자(Person) 삭제 시 작업 항목 처리 (외래키 제약)
- ✅ 필수 필드 NULL 방지
- ✅ 날짜 형식 검증

---

### 5. Swagger API 문서 테스트

#### 5.1 문서 정확성
**테스트 케이스:**
- ✅ `/api/swagger` 또는 `/api/openapi.json` 접근 가능
- ✅ Work Items API 엔드포인트가 문서에 포함됨
- ✅ 스키마 정의가 정확함 (WorkItem, WorkItemCreatePayload, WorkItemUpdatePayload)
- ✅ 예제 요청/응답이 올바름
- ✅ 에러 응답 문서화됨

---

### 6. 통합 테스트 시나리오

#### 시나리오 1: 작업 항목 생성 및 할당
1. 프로젝트 선택
2. 새 작업 항목 생성 (담당자: Person A, 작업량: 50%)
3. 동일 담당자에게 추가 작업 항목 생성 시도 (작업량: 60%, 기간 겹침)
4. **예상**: 400 에러 (총 110% 초과)
5. 작업량을 50%로 조정하여 재시도
6. **예상**: 성공 (총 100%)

#### 시나리오 2: 작업 항목 상태 변경
1. 작업 항목 생성 (상태: "예정됨")
2. 상태를 "진행중"으로 변경
3. 상태를 "완료됨"으로 변경
4. **검증**: 각 상태 변경이 DB에 반영됨
5. **검증**: "완료됨" 상태 작업은 작업량 계산에서 제외됨

#### 시나리오 3: 작업 항목 수정 및 작업량 재계산
1. Person A에게 50% 작업량 할당 (2025-01-01 ~ 2025-01-31)
2. 작업량을 80%로 증가
3. **검증**: 기존 작업과 합산 시 100% 이하인지 확인
4. 작업량을 60%로 증가 시도 (기존 작업 50% + 새 작업 60% = 110%)
5. **예상**: 400 에러

---

### 7. 성능 테스트

#### 7.1 대량 데이터 처리
**테스트 케이스:**
- ✅ 100개 이상의 작업 항목 조회 성능
- ✅ 작업량 계산 쿼리 성능 (날짜 범위 검색)
- ✅ 동시 요청 처리 (동일 담당자에게 여러 작업 할당 시도)

---

### 8. 에러 처리 테스트

#### 8.1 네트워크 에러
- ✅ 네트워크 실패 시 에러 메시지 표시
- ✅ 재시도 로직 (React Query 자동 재시도)

#### 8.2 검증 에러
- ✅ 잘못된 날짜 형식
- ✅ 범위를 벗어난 작업량 (음수, 100 초과)
- ✅ 필수 필드 누락
- ✅ 존재하지 않는 프로젝트/담당자 ID

---

## 테스트 실행 체크리스트

### API 테스트
- [ ] GET /api/work-items (projectId)
- [ ] GET /api/work-items (assigneeId)
- [ ] POST /api/work-items (성공 케이스)
- [ ] POST /api/work-items (작업량 초과 에러)
- [ ] PUT /api/work-items/{id} (성공 케이스)
- [ ] PUT /api/work-items/{id} (작업량 초과 에러)
- [ ] DELETE /api/work-items/{id}

### UI 테스트
- [ ] 프로젝트 상세 페이지에서 작업 항목 목록 표시
- [ ] 작업 항목 추가 다이얼로그
- [ ] 작업 항목 수정 다이얼로그
- [ ] 작업 항목 삭제 확인
- [ ] 작업량 검증 메시지 표시

### 통합 테스트
- [ ] 작업량 100% 초과 방지 시나리오
- [ ] 상태 변경 시나리오
- [ ] 작업 항목 수정 및 재계산 시나리오

### Swagger 문서
- [ ] Swagger UI에서 Work Items API 확인
- [ ] 스키마 정의 확인
- [ ] 예제 요청/응답 확인

---

## 발견된 이슈 및 해결 방법

(테스트 실행 후 기록)

---

## 다음 단계

1. **10.4**: Work Item Templates and Bulk Operations 구현
2. **10.5**: Gantt Chart Visualization Component 구현

