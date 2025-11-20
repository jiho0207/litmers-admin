# 소프트웨어 요구사항 명세서 (SRS)
## 리소스 대시보드 (Resource Dashboard)

**문서 버전:** 1.0  
**작성일:** 2025년 1월  
**대상:** 개발팀  
**상위 문서:** [리트머스 통합 관리 시스템 SRS](./SRS.md)

---

## 1. 개요

### 1.1 목적
리소스 대시보드는 관리자 대시보드의 하위 메뉴로, 조직의 인력(리소스) 배치 현황과 활용도를 실시간으로 파악할 수 있는 시각화 도구입니다. 프로젝트 매니저와 관리자가 인력 배분을 최적화하고, 과부하 또는 유휴 상태의 인력을 식별하여 효율적인 리소스 관리를 가능하게 합니다.

### 1.2 범위
- **접근 권한:** `accessAdminDashboard` 권한을 가진 사용자만 접근 가능
- **주요 기능:**
  - 인력별 배정 현황 조회
  - 시간대별 리소스 가용률 시각화
  - 프로젝트별 리소스 배분 현황
  - 역할별 리소스 활용도 분석
  - 기술 스택별 리소스 매트릭스
  - 과부하/유휴 인력 식별

### 1.3 사용자 스토리
- **PM/관리자:** "다음 주에 투입 가능한 개발자가 누가 있는지 빠르게 확인하고 싶어요"
- **PM/관리자:** "현재 과부하 상태인 팀원을 파악하여 업무를 재분배하고 싶어요"
- **관리자:** "각 프로젝트에 얼마나 많은 인력이 투입되고 있는지 전체적으로 보고 싶어요"
- **관리자:** "특정 기술 스택을 가진 인력의 활용도를 분석하고 싶어요"

---

## 2. 기능 요구사항

### 2.1 대시보드 레이아웃

#### 2.1.1 상단 요약 섹션
**KPI 카드 (4개)**

1. **총 인력 수**
   - 현재 활성 상태인 인력 총 수
   - 계약 유형별 분류 (정규직/계약직/프리랜서)
   - 전월 대비 증감률 표시

2. **평균 가용률**
   - 전체 인력의 평균 업무 가용률 (%)
   - 계산 공식: `100 - 평균 업무 비중`
   - 색상 코드: 녹색(70% 이상), 주황색(40-69%), 빨간색(40% 미만)

3. **프로젝트 배정률**
   - 현재 프로젝트에 배정된 인력 비율 (%)
   - 계산 공식: `배정된 인력 수 / 전체 활성 인력 수 × 100`
   - 미배정 인력 수 표시

4. **이번 주 총 작업 시간**
   - 이번 주(월~금) 전체 인력의 예상 작업 시간 합계
   - 실제 작업 시간과 비교 (진행률 표시)
   - 초과 근무 시간 별도 표시

#### 2.1.2 필터 및 검색
- **기간 선택:** 
  - 이번 주, 다음 주, 이번 달, 다음 달, 커스텀 범위
  - 날짜 범위 선택 (시작일 ~ 종료일)
- **역할 필터:** PM, Designer, Dev, No-code, QA, Sales (다중 선택 가능)
- **계약 유형 필터:** 정규직, 계약직, 프리랜서 (다중 선택 가능)
- **상태 필터:** 
  - 전체, 과부하(업무 비중 100% 초과), 적정(70-100%), 여유(70% 미만), 미배정
- **검색:** 인력 이름, 기술 스택으로 검색

### 2.2 리소스 배정 현황

#### 2.2.1 타임라인 뷰
**Gantt 차트 형식의 리소스 타임라인**

- **세로축 (Y축):** 인력 목록
  - 인력 이름
  - 역할 배지
  - 현재 가용률 표시 (%)
  - 기술 스택 아이콘 (최대 3개)
  
- **가로축 (X축):** 시간 (날짜 또는 주)
  - 오늘 날짜 하이라이트
  - 주말 배경색 구분
  - 공휴일 표시
  
- **작업 바 (Task Bar):**
  - 각 인력의 배정된 작업을 색상 있는 바로 표시
  - 바 색상: 프로젝트별 고유 색상
  - 바 높이: 업무 비중 (%)에 비례
  - 호버 시 툴팁:
    - 프로젝트명
    - 작업명
    - 업무 비중 (%)
    - 기간 (시작일 ~ 종료일)
    - 예상 작업 시간
  - 클릭 시: 작업 상세 정보 사이드바 열림
  
- **가용률 인디케이터:**
  - 각 인력의 일별/주별 가용률을 색상 코드로 표시
  - 녹색: 70% 미만 (여유)
  - 주황색: 70-100% (적정)
  - 빨간색: 100% 초과 (과부하)
  - 회색: 작업 없음 (미배정)

#### 2.2.2 테이블 뷰
**리소스 목록 테이블**

| 컬럼명 | 설명 | 정렬 가능 | 필터 가능 |
|--------|------|-----------|-----------|
| 이름 | 인력 이름 | O | - |
| 역할 | PM, Designer, Dev 등 | O | O |
| 계약 유형 | 정규직, 계약직, 프리랜서 | O | O |
| 현재 가용률 | 선택 기간 평균 가용률 (%) | O | - |
| 배정 프로젝트 수 | 현재 배정된 프로젝트 수 | O | - |
| 이번 주 작업 시간 | 예상/실제 시간 | O | - |
| 기술 스택 | 주요 기술 스택 (최대 5개) | - | O |
| 상태 | 과부하/적정/여유/미배정 | O | O |
| 액션 | 상세보기, 작업 배정 버튼 | - | - |

**인터랙션:**
- 행 클릭: 인력 상세 정보 사이드바 열림
- 작업 배정 버튼: 해당 인력에게 새 작업 배정 다이얼로그 열림
- 내보내기: CSV, Excel 형식으로 테이블 데이터 다운로드

#### 2.2.3 캘린더 뷰
**월간 리소스 가용률 히트맵**

- **그리드 구조:** 7열(월~일) × 4~5행(주)
- **각 셀:**
  - 날짜 표시
  - 해당 날짜의 전체 팀 평균 가용률
  - 색상 코드: 진한 녹색(높은 가용률) ~ 진한 빨간색(낮은 가용률)
  - 클릭 시: 해당 날짜의 인력별 상세 현황 팝업
- **사이드바:**
  - 선택된 날짜의 인력 목록
  - 각 인력의 배정된 작업
  - 예상 작업 시간
  - 가용률

### 2.3 프로젝트별 리소스 배분

#### 2.3.1 프로젝트 리소스 카드
**각 프로젝트별 리소스 배정 현황 카드**

- **카드 헤더:**
  - 프로젝트명
  - 프로젝트 상태 배지
  - 고객사명
  - 프로젝트 기간 (시작일 ~ 종료일)
  
- **카드 본문:**
  - **배정 인력 수:** 현재 배정된 인력 수
  - **역할별 구성:** 역할별 인력 수 (예: PM 1, Dev 3, Designer 1)
  - **총 작업 시간:** 예상/실제 작업 시간 합계
  - **평균 업무 비중:** 배정된 인력의 평균 업무 비중 (%)
  - **리소스 비용:** 예상/실제 인건비
  
- **카드 푸터:**
  - **인력 아바타:** 배정된 인력의 프로필 사진/이니셜 (최대 5개, 이상은 +N)
  - **상세보기 버튼:** 프로젝트 상세 페이지로 이동
  - **리소스 조정 버튼:** 리소스 재배정 다이얼로그 열림

#### 2.3.2 프로젝트 비교 차트
**막대 그래프 또는 버블 차트**

- **X축:** 프로젝트명
- **Y축:** 배정 인력 수 또는 총 작업 시간
- **색상:** 프로젝트 상태 (진행/계획/보류)
- **인터랙션:**
  - 막대 호버: 상세 정보 툴팁
  - 막대 클릭: 해당 프로젝트의 리소스 상세 뷰 열림

### 2.4 역할별 리소스 분석

#### 2.4.1 역할별 리소스 현황 카드
**각 역할(PM, Designer, Dev, etc.)별 카드**

- **총 인력 수:** 해당 역할의 활성 인력 수
- **평균 가용률:** 해당 역할의 평균 가용률 (%)
- **배정률:** 프로젝트에 배정된 인력 비율 (%)
- **총 작업 시간:** 이번 주/이번 달 총 작업 시간
- **주요 기술 스택:** 해당 역할의 인력들이 보유한 주요 기술 (빈도순)
- **인력 목록:** 해당 역할의 인력 이름 (클릭 시 상세 정보)

#### 2.4.2 역할별 가용률 차트
**도넛 차트 또는 방사형 차트**

- **각 섹션:** 역할별 평균 가용률
- **색상 코드:** 녹색(높은 가용률) ~ 빨간색(낮은 가용률)
- **중앙 텍스트:** 전체 평균 가용률
- **인터랙션:**
  - 섹션 호버: 해당 역할의 상세 정보 툴팁
  - 섹션 클릭: 해당 역할의 인력 목록 필터링

### 2.5 기술 스택별 리소스 매트릭스

#### 2.5.1 기술 스택 히트맵
**기술 스택 × 인력 매트릭스**

- **행 (Row):** 기술 스택 목록 (React, TypeScript, Python, etc.)
- **열 (Column):** 인력 이름
- **셀 색상:** 
  - 진한 파란색: 해당 기술 스택 보유
  - 회색: 미보유
  - 호버 시: 인력의 모든 기술 스택 표시
- **필터:**
  - 특정 기술 스택 선택 시, 해당 기술을 가진 인력만 표시
  - 역할 필터 적용 가능
- **정렬:**
  - 기술 스택별 인력 수 내림차순
  - 인력별 기술 스택 수 내림차순

#### 2.5.2 기술 스택 수요 분석
**현재 프로젝트에서 필요한 기술 스택과 보유 인력 비교**

- **막대 그래프:**
  - X축: 기술 스택
  - Y축: 인력 수
  - 파란색 막대: 해당 기술을 가진 인력 수
  - 주황색 막대: 해당 기술이 필요한 프로젝트 수
- **부족/잉여 지표:**
  - 빨간색 경고: 수요 > 공급 (부족)
  - 녹색 표시: 수요 ≤ 공급 (충분)

### 2.6 과부하/유휴 인력 식별

#### 2.6.1 알림 배너
**대시보드 상단에 중요 알림 표시**

- **과부하 인력 알림:**
  - "⚠️ 3명의 인력이 과부하 상태입니다. (업무 비중 100% 초과)"
  - 클릭 시: 과부하 인력 목록으로 스크롤
  
- **유휴 인력 알림:**
  - "ℹ️ 5명의 인력이 작업에 배정되지 않았습니다."
  - 클릭 시: 미배정 인력 목록으로 스크롤

#### 2.6.2 과부하 인력 목록
**업무 비중 100% 초과 인력**

- **테이블 형식:**
  - 이름, 역할, 현재 업무 비중 (%), 배정 프로젝트, 초과 작업 시간
- **정렬:** 업무 비중 내림차순
- **액션:**
  - "작업 재분배" 버튼: 작업을 다른 인력에게 이동
  - "프로젝트 조정" 버튼: 프로젝트 일정 조정 제안

#### 2.6.3 유휴 인력 목록
**작업에 배정되지 않은 인력**

- **카드 형식:**
  - 인력 이름, 역할, 기술 스택
  - 마지막 작업 종료일
  - 가용 시작일
- **정렬:** 유휴 기간 내림차순
- **액션:**
  - "작업 배정" 버튼: 새 작업 배정 다이얼로그
  - "프로젝트 추천" 버튼: 기술 스택 기반 적합 프로젝트 제안

### 2.7 리소스 예측 및 시뮬레이션

#### 2.7.1 향후 4주 예측
**미래 기간의 리소스 가용률 예측**

- **꺾은선 그래프:**
  - X축: 주 (Week 1, Week 2, Week 3, Week 4)
  - Y축: 평균 가용률 (%)
  - 파란선: 예상 가용률 (현재 작업 배정 기반)
  - 회색 음영: 예측 불확실성 범위
- **주요 이벤트 표시:**
  - 프로젝트 시작/종료일
  - 인력 입사/퇴사일
  - 공휴일

#### 2.7.2 What-If 시뮬레이션
**가상 시나리오 분석**

- **시나리오 설정:**
  - 새 프로젝트 추가
  - 인력 추가/제거
  - 작업 기간 변경
- **시뮬레이션 결과:**
  - 변경 전/후 가용률 비교
  - 영향 받는 인력 목록
  - 잠재적 과부하/유휴 인력
- **액션:**
  - "변경 적용" 버튼: 시뮬레이션 결과를 실제 데이터에 적용
  - "리셋" 버튼: 시뮬레이션 초기화

---

## 3. 데이터 모델

### 3.1 리소스 가용률 계산

#### 3.1.1 개인 가용률
\`\`\`typescript
interface PersonAvailability {
  personId: string
  date: string // YYYY-MM-DD
  totalWorkloadPct: number // 해당 날짜의 총 업무 비중 (%)
  availabilityPct: number // 100 - totalWorkloadPct
  workItems: {
    workItemId: string
    projectId: string
    projectName: string
    workloadPct: number
    estimatedHours: number
  }[]
  status: "overloaded" | "optimal" | "available" | "unassigned"
}
\`\`\`

**계산 로직:**
\`\`\`typescript
function calculatePersonAvailability(
  personId: string,
  date: Date,
  projects: Project[]
): PersonAvailability {
  const workItems = projects
    .flatMap(p => p.workItems)
    .filter(w => 
      w.assigneeId === personId &&
      w.start <= date &&
      w.end >= date
    )
  
  const totalWorkloadPct = workItems.reduce((sum, w) => sum + w.workloadPct, 0)
  const availabilityPct = Math.max(0, 100 - totalWorkloadPct)
  
  let status: "overloaded" | "optimal" | "available" | "unassigned"
  if (totalWorkloadPct > 100) status = "overloaded"
  else if (totalWorkloadPct >= 70) status = "optimal"
  else if (totalWorkloadPct > 0) status = "available"
  else status = "unassigned"
  
  return {
    personId,
    date: date.toISOString().split('T')[0],
    totalWorkloadPct,
    availabilityPct,
    workItems: workItems.map(w => ({
      workItemId: w.id,
      projectId: /* find project id */,
      projectName: /* find project name */,
      workloadPct: w.workloadPct,
      estimatedHours: w.estimatedWorkHours || 0
    })),
    status
  }
}
\`\`\`

#### 3.1.2 프로젝트 리소스 배분
\`\`\`typescript
interface ProjectResourceAllocation {
  projectId: string
  projectName: string
  assignedPeople: {
    personId: string
    personName: string
    role: PersonRole
    workloadPct: number
    estimatedHours: number
    estimatedCost: number
    workItems: number // 배정된 작업 수
  }[]
  totalWorkHours: number
  totalCost: number
  averageWorkloadPct: number
  roleDistribution: {
    role: PersonRole
    count: number
    percentage: number
  }[]
}
\`\`\`

#### 3.1.3 역할별 리소스 통계
\`\`\`typescript
interface RoleResourceStats {
  role: PersonRole
  totalPeople: number
  activePeople: number
  averageAvailabilityPct: number
  assignmentRate: number // 배정된 인력 비율 (%)
  totalWorkHours: number // 이번 주/달 총 작업 시간
  topSkills: {
    skill: string
    peopleCount: number
  }[]
}
\`\`\`

### 3.2 데이터 쿼리 및 필터링

#### 3.2.1 시간 범위 필터
\`\`\`typescript
interface TimeRangeFilter {
  from: Date
  to: Date
  granularity: "day" | "week" | "month"
}

function getWorkItemsInRange(
  workItems: WorkItem[],
  range: TimeRangeFilter
): WorkItem[] {
  return workItems.filter(w => 
    // Work item overlaps with the range
    (w.start <= range.to && w.end >= range.from)
  )
}
\`\`\`

#### 3.2.2 리소스 상태 필터
\`\`\`typescript
interface ResourceStatusFilter {
  statuses: ("overloaded" | "optimal" | "available" | "unassigned")[]
  roles?: PersonRole[]
  contractTypes?: ContractType[]
  minAvailability?: number // 최소 가용률 (%)
  maxAvailability?: number // 최대 가용률 (%)
}
\`\`\`

---

## 4. UI/UX 요구사항

### 4.1 디자인 시스템

#### 4.1.1 색상 팔레트
**리소스 상태 색상:**
- 과부하 (Overloaded): `hsl(var(--destructive))` - 빨간색
- 적정 (Optimal): `hsl(var(--warning))` - 주황색
- 여유 (Available): `hsl(var(--success))` - 녹색
- 미배정 (Unassigned): `hsl(var(--muted))` - 회색

**프로젝트 색상:**
- 각 프로젝트에 고유한 색상 할당 (자동 생성 또는 수동 설정)
- 타임라인 뷰의 작업 바에 사용

#### 4.1.2 타이포그래피
- **제목:** `text-2xl font-semibold`
- **섹션 헤더:** `text-lg font-medium`
- **카드 타이틀:** `text-base font-medium`
- **본문:** `text-sm`
- **캡션:** `text-xs text-muted-foreground`

#### 4.1.3 간격 및 레이아웃
- **섹션 간격:** `space-y-6`
- **카드 간격:** `gap-4`
- **카드 패딩:** `p-6`
- **반응형 그리드:** 
  - 모바일: 1열
  - 태블릿: 2열
  - 데스크톱: 3-4열

### 4.2 인터랙션 패턴

#### 4.2.1 로딩 상태
- **초기 로딩:** 
  - 전체 페이지 스켈레톤
  - 로딩 스피너와 "리소스 데이터를 불러오는 중..." 메시지
- **부분 로딩:**
  - 섹션별 스켈레톤
  - 필터 변경 시 부드러운 전환 애니메이션

#### 4.2.2 에러 상태
- **데이터 로드 실패:**
  - 에러 아이콘과 메시지 표시
  - "다시 시도" 버튼
- **필터 결과 없음:**
  - "조건에 맞는 리소스가 없습니다" 메시지
  - 필터 초기화 버튼

#### 4.2.3 호버 효과
- **카드:** 살짝 올라가는 효과 (`hover:shadow-md hover:-translate-y-1`)
- **타임라인 바:** 강조 테두리와 툴팁
- **테이블 행:** 배경색 변경 (`hover:bg-muted/50`)

#### 4.2.4 드래그 앤 드롭 (향후 구현)
- 타임라인 뷰에서 작업 바를 드래그하여 다른 인력에게 재배정
- 드래그 중: 반투명 효과, 드롭 가능 영역 하이라이트
- 드롭 후: 변경 확인 다이얼로그

### 4.3 반응형 디자인

#### 4.3.1 모바일 (< 768px)
- KPI 카드: 1열 스택
- 타임라인 뷰: 가로 스크롤 (인력 이름 고정)
- 테이블 뷰: 중요 컬럼만 표시, "더보기" 버튼으로 확장
- 필터: 하단 시트 (Bottom Sheet)로 표시

#### 4.3.2 태블릿 (768px - 1024px)
- KPI 카드: 2열
- 타임라인 뷰: 축소된 폰트, 일주일 단위 표시
- 테이블 뷰: 주요 컬럼 표시
- 필터: 상단에 접을 수 있는 패널

#### 4.3.3 데스크톱 (> 1024px)
- KPI 카드: 4열
- 타임라인 뷰: 전체 기능, 2-4주 단위 표시
- 테이블 뷰: 모든 컬럼 표시
- 필터: 좌측 사이드바 또는 상단 고정

---

## 5. 성능 요구사항

### 5.1 응답 시간
- **초기 로드:** 3초 이내
- **필터 적용:** 1초 이내
- **차트 렌더링:** 2초 이내
- **인터랙션 피드백:** 100ms 이내 (호버, 클릭)

### 5.2 데이터 처리
- **최대 인력 수:** 100명
- **최대 프로젝트 수:** 1,000개
- **최대 작업 수:** 10,000개
- **표시 기간:** 최대 12개월

### 5.3 최적화 전략
- **가상 스크롤링:** 긴 목록 (타임라인, 테이블)에 적용
- **데이터 캐싱:** 필터 변경 시 재계산 최소화
- **지연 로딩:** 차트는 뷰포트에 들어올 때 렌더링
- **메모이제이션:** 복잡한 계산 결과 캐시 (useMemo, useCallback)

---

## 6. 보안 및 권한

### 6.1 접근 제어
- **필수 권한:** `accessAdminDashboard`
- **추가 권한 (선택):**
  - `viewProjectCosts`: 프로젝트별 리소스 비용 표시
  - `accessPeopleManagement`: 인력 상세 정보 및 수정 기능 접근

### 6.2 데이터 마스킹
- **연봉 정보:** `viewProjectCosts` 권한 없으면 비용 정보 숨김
- **민감 메모:** 작업 메모 중 "기밀", "비공개" 키워드가 있으면 마스킹

### 6.3 감사 로그
- 다음 액션에 대해 감사 로그 생성:
  - 리소스 재배정
  - 작업 추가/수정/삭제
  - 필터 내보내기 (CSV/Excel)

---

## 7. 기술 스택 및 구현

### 7.1 프론트엔드 라이브러리

#### 7.1.1 차트 라이브러리
- **Recharts:** KPI 카드, 역할별 차트, 프로젝트 비교 차트
- **react-calendar-heatmap:** 기술 스택 히트맵, 캘린더 뷰
- **react-big-calendar 또는 FullCalendar:** 타임라인 뷰 (Gantt)

#### 7.1.2 테이블 라이브러리
- **@tanstack/react-table:** 정렬, 필터링, 페이지네이션 기능
- **react-window 또는 react-virtualized:** 가상 스크롤링

#### 7.1.3 UI 컴포넌트
- **shadcn/ui:** 버튼, 카드, 다이얼로그, 드롭다운 등 기본 컴포넌트
- **date-fns:** 날짜 계산 및 포맷팅
- **lucide-react:** 아이콘

### 7.2 컴포넌트 구조

\`\`\`
components/
  dashboard/
    resource-dashboard/
      resource-dashboard.tsx          # 메인 컨테이너
      resource-kpi-cards.tsx           # KPI 카드 섹션
      resource-filters.tsx             # 필터 패널
      resource-timeline-view.tsx       # 타임라인 뷰 (Gantt)
      resource-table-view.tsx          # 테이블 뷰
      resource-calendar-view.tsx       # 캘린더 뷰
      project-resource-cards.tsx       # 프로젝트별 리소스 카드
      project-comparison-chart.tsx     # 프로젝트 비교 차트
      role-resource-cards.tsx          # 역할별 리소스 카드
      role-availability-chart.tsx      # 역할별 가용률 차트
      skill-heatmap.tsx                # 기술 스택 히트맵
      skill-demand-chart.tsx           # 기술 스택 수요 분석
      overloaded-resources.tsx         # 과부하 인력 목록
      idle-resources.tsx               # 유휴 인력 목록
      resource-forecast-chart.tsx      # 향후 예측 차트
      what-if-simulator.tsx            # What-If 시뮬레이션
      resource-detail-sidebar.tsx      # 인력 상세 정보 사이드바
\`\`\`

### 7.3 상태 관리

#### 7.3.1 로컬 상태 (useState)
- 필터 값 (dateRange, selectedRoles, selectedStatus, etc.)
- UI 상태 (모달 열림/닫힘, 선택된 인력, 호버 상태)

#### 7.3.2 글로벌 상태 (DataStore)
- projects, people, settings (기존 스토어 활용)

#### 7.3.3 파생 상태 (useMemo)
- 필터링된 인력 목록
- 계산된 가용률 데이터
- 차트 데이터

---

## 8. 테스트 전략

### 8.1 단위 테스트
- **가용률 계산 함수:** `calculatePersonAvailability()`
- **프로젝트 리소스 집계 함수:** `aggregateProjectResources()`
- **필터링 로직:** `filterResourcesByStatus()`

### 8.2 통합 테스트
- 필터 변경 시 차트 및 테이블 업데이트
- 타임라인 뷰에서 작업 호버 시 툴팁 표시
- 인력 상세 정보 사이드바 열기/닫기

### 8.3 E2E 테스트
- 사용자가 리소스 대시보드에 접근
- 필터를 적용하여 과부하 인력 확인
- 과부하 인력에게 작업 재배정
- 변경 사항이 타임라인에 반영됨

---

## 9. 향후 확장 계획

### 9.1 단기 (3개월 이내)
- **드래그 앤 드롭 작업 재배정:** 타임라인 뷰에서 직접 작업 이동
- **알림 설정:** 과부하/유휴 인력 발생 시 이메일/Teams 알림
- **리포트 생성:** 주간/월간 리소스 활용 리포트 자동 생성 (PDF)

### 9.2 중기 (6개월 이내)
- **AI 기반 작업 배정 추천:** 기술 스택, 가용률, 과거 성과를 고려한 최적 배정
- **예측 분석:** 머신러닝 모델로 미래 리소스 부족/잉여 예측
- **리소스 풀 관리:** 프리랜서/외주 인력 풀 통합 관리

### 9.3 장기 (12개월 이내)
- **인력 스킬 개발 추적:** 교육 이수, 프로젝트 경험 기반 스킬 레벨 관리
- **비용 최적화 시뮬레이션:** 인력 구성 변경 시 비용 영향 분석
- **타 시스템 연동:** Jira, Asana 등 프로젝트 관리 도구와 동기화

---

## 10. 용어 정의

| 용어 | 영문 | 설명 |
|-----|------|------|
| 리소스 | Resource | 프로젝트에 투입되는 인력 |
| 가용률 | Availability Rate | 업무에 투입되지 않은 여유 시간 비율 (%) |
| 업무 비중 | Workload Percentage | 특정 기간 동안 특정 작업에 할애하는 시간 비율 (%) |
| 배정률 | Assignment Rate | 프로젝트에 배정된 인력 비율 (%) |
| 과부하 | Overloaded | 업무 비중이 100%를 초과하는 상태 |
| 유휴 | Idle/Unassigned | 작업에 배정되지 않은 상태 |
| 타임라인 뷰 | Timeline View | Gantt 차트 형식의 리소스 배정 현황 |
| 히트맵 | Heatmap | 데이터 밀도를 색상으로 표현한 차트 |
| What-If 시뮬레이션 | What-If Simulation | 가상 시나리오를 설정하여 결과를 예측하는 기능 |

---

## 11. 참고 문서

- [리트머스 통합 관리 시스템 SRS](./SRS.md)
- [Next.js 16 문서](https://nextjs.org/docs)
- [Recharts 문서](https://recharts.org/en-US/)
- [TanStack Table 문서](https://tanstack.com/table/latest)

---

**문서 이력**

| 버전 | 날짜 | 작성자 | 변경 내용 |
|-----|------|--------|----------|
| 1.0 | 2025-01-30 | v0 | 리소스 대시보드 SRS 초안 작성 |

---

**문서 끝**
