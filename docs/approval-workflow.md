# 회원가입 및 인력 매칭 승인 프로세스 (Litmers Admin)

## 개요
사용자가 회원가입 시 기존 인력(people) 데이터베이스와 자동 매칭을 시도하고, 매칭 결과에 따라 즉시 승인 또는 관리자 승인 대기 상태로 처리됩니다.

---

## 프로세스 흐름

### 1️⃣ 회원가입 시도
**Actor: 사용자 (User)**
- 이메일, 비밀번호, 이름, 전화번호(선택) 입력
- `POST /api/auth/signup` 호출

**Actor: 시스템 (System)**
- 이메일 형식 검사
- 이메일 소문자 변환 및 공백 제거 (normalize)
- 인력 DB(`people` 테이블)에서 이메일 매칭 확인:
  - `email` (주 이메일) 컬럼 검색
  - `secondary_email` (보조 이메일) 컬럼 검색

---

### 2️⃣ 자동 매칭 분기

```
┌─────────────────────────────────────────────────────────────┐
│                    이메일 매칭 결과                          │
└─────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┼─────────────┐
                │             │             │
          [Primary 일치]  [Secondary 일치]  [부분/불일치]
                │             │             │
                ▼             ▼             ▼
          ┌─────────┐   ┌─────────┐   ┌─────────────┐
          │ 즉시승인 │   │ 즉시승인 │   │ 승인 대기   │
          └─────────┘   └─────────┘   └─────────────┘
          status:       status:       status:
          active        active        pending_approval
                                      또는 needs_review
```

#### 조건 1: Primary Email 일치
- **match_type**: `exact_primary`
- **user_status**: `active`
- **처리**: 
  - 즉시 활성화
  - `person_id` 자동 연결
  - 로그인 가능
  - **승인 요청 생성 안함**

#### 조건 2: Secondary Email 일치
- **match_type**: `exact_secondary`
- **user_status**: `active`
- **처리**: 위와 동일

#### 조건 3: 부분 일치 (이름, 전화번호 등)
- **match_type**: `partial`
- **user_status**: `needs_review`
- **처리**:
  - 후보 인력 목록(`candidate_people_ids`) 저장
  - 승인 요청 레코드 생성
  - 관리자 알림 전송
  - 로그인 차단

#### 조건 4: 일치 없음
- **match_type**: `no_match`
- **user_status**: `pending_approval`
- **처리**:
  - 승인 요청 레코드 생성 (후보 없음)
  - 관리자 알림 전송
  - 로그인 차단

---

### 3️⃣ 승인 요청 생성 (Approvals)

**Actor: 시스템 (System)**

`approvals` 테이블에 레코드 삽입:
```sql
{
  id: UUID,
  user_id: UUID,           -- 가입 신청자 ID
  match_type: enum,         -- exact_primary | exact_secondary | partial | no_match
  candidate_people_ids: [], -- 매칭 후보 인력 ID 배열
  linked_person_id: NULL,   -- 승인 후 연결될 인력 ID
  status: 'pending',        -- pending | approved | rejected
  created_at: timestamp
}
```

---

### 4️⃣ 관리자 승인 단계

**Actor: 관리자 (Admin)**

#### 4.1 승인 요청 목록 조회
```
GET /api/approvals
```

응답:
```json
{
  "data": {
    "approvals": [
      {
        "id": "approval-uuid",
        "match_type": "partial",
        "user": {
          "email": "user@example.com",
          "fullName": "홍길동",
          "phone": "010-1234-5678"
        },
        "candidatePeople": [
          {
            "id": "person-uuid-1",
            "name": "홍길동",
            "email": "hong@company.com",
            "role": "Dev"
          }
        ]
      }
    ]
  }
}
```

#### 4.2 승인 결정 옵션

```
┌───────────────────────────────────────────────┐
│           관리자 승인 화면                      │
├───────────────────────────────────────────────┤
│ 가입자: user@example.com (홍길동)              │
│ 매칭 유형: 부분 일치                           │
│                                               │
│ 후보 인력:                                     │
│  ☐ 홍길동 (Dev, hong@company.com)             │
│  ☐ 홍길동 (Designer, gilldong@company.com)    │
│                                               │
│ ┌─────────────────────────────────────────┐  │
│ │ ✅ 기존 인력과 연결 (선택한 인력)         │  │
│ └─────────────────────────────────────────┘  │
│ ┌─────────────────────────────────────────┐  │
│ │ ✳️ 신규 인력 생성 후 연결                 │  │
│ └─────────────────────────────────────────┘  │
│ ┌─────────────────────────────────────────┐  │
│ │ ❌ 거절 (사유 입력)                      │  │
│ └─────────────────────────────────────────┘  │
└───────────────────────────────────────────────┘
```

---

### 5️⃣ 승인 처리

#### 5.1 기존 인력과 연결
```
POST /api/approvals/{approvalId}/approve
{
  "linkedPersonId": "person-uuid"
}
```

**시스템 처리**:
1. `approvals` 테이블 업데이트:
   - `status` → `approved`
   - `linked_person_id` → 선택한 인력 ID
   - `reviewed_by` → 관리자 정보
   - `reviewed_at` → 현재 시각

2. 사용자 메타데이터 업데이트:
   - `status` → `active`
   - `person_id` → 연결된 인력 ID

3. 사용자에게 승인 이메일 발송
4. 감사 로그 기록

#### 5.2 신규 인력 생성 후 연결
```
POST /api/approvals/{approvalId}/approve
{
  "createNewPerson": true,
  "newPersonData": {
    "name": "홍길동",
    "role": "Dev",
    "contractType": "정규직",
    "annualSalary": 50000000,
    "skillStacks": ["React", "Node.js"]
  }
}
```

**시스템 처리**:
1. **`POST /api/people` 자동 실행**:
   - 새 인력 레코드 생성
   - 가입자 이메일/전화번호 자동 매핑
   - `source` 필드에 `self_register` 표시

2. 승인 처리 (5.1과 동일)

3. 생성된 인력 ID로 사용자 연결

---

### 6️⃣ 거절 처리

```
POST /api/approvals/{approvalId}/reject
{
  "reason": "회사 직원이 아닙니다"
}
```

**시스템 처리**:
1. `approvals` 테이블 업데이트:
   - `status` → `rejected`
   - `rejection_reason` → 사유 저장
   - `reviewed_by`, `reviewed_at` 기록

2. 사용자 상태 업데이트:
   - `status` → `rejected`
   - 사용자 차단 (ban_duration: 100년)

3. 거절 이메일 발송 (사유 포함)

4. 감사 로그 기록

---

### 7️⃣ 예외 및 보완 흐름

#### 재입사자
- **상황**: 퇴사자 (`people.active = false`)
- **처리**: 승인 시 `active = true`로 복원 후 연결

#### 이메일 인증 미완료
- **상황**: `email_confirmed_at = NULL`
- **처리**: 승인 불가, 이메일 인증 안내

#### 회사 도메인 외 이메일
- **규칙**: `@company.com` 외 도메인은 무조건 관리자 승인 필요
- **처리**: 자동으로 `pending_approval` 상태

#### 동명이인 다중 후보
- **상황**: 같은 이름으로 여러 인력 존재
- **처리**: 자동으로 `needs_review` 처리, 관리자가 선택

---

## API 엔드포인트 요약

| 메서드 | 엔드포인트 | 설명 | 권한 |
|--------|-----------|------|------|
| POST | `/api/auth/signup` | 회원가입 (자동 매칭 포함) | Public |
| POST | `/api/auth/login` | 로그인 (active 상태만 허용) | Public |
| GET | `/api/approvals` | 승인 요청 목록 조회 | Admin |
| POST | `/api/approvals/{id}/approve` | 승인 처리 | Admin |
| POST | `/api/approvals/{id}/reject` | 거절 처리 | Admin |

---

## 데이터베이스 스키마

### `approvals` 테이블
```sql
CREATE TABLE approvals (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  match_type match_type NOT NULL,  -- enum: exact_primary, exact_secondary, partial, no_match
  candidate_people_ids UUID[],
  linked_person_id UUID REFERENCES people(id),
  status approval_status DEFAULT 'pending',  -- enum: pending, approved, rejected
  reviewed_by TEXT,
  reviewed_at TIMESTAMP,
  rejection_reason TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### `auth.users` (metadata)
```json
{
  "user_metadata": {
    "full_name": "홍길동",
    "phone": "010-1234-5678",
    "role": "member",
    "status": "active",        // active | pending_approval | needs_review | rejected
    "person_id": "person-uuid" // 연결된 인력 ID
  }
}
```

---

## 감사 로그
모든 승인/거절 이력은 `audit_logs`에 자동 기록됩니다:
- Entity: `User` 또는 `Approval`
- Action: `APPROVE`, `REJECT`, `CREATE`
- Actor: 관리자 이메일
- Diff: 변경 사항 (상태, 연결 인력 등)

---

## UI 플로우 차트

```
👤 사용자              ⚙️ 시스템              🧑‍💼 관리자
     │                      │                      │
     │  회원가입 요청        │                      │
     ├─────────────────────>│                      │
     │                      │ 이메일 매칭 확인     │
     │                      │                      │
     │                ┌─────┴─────┐                │
     │          [Primary 일치]    [불일치]         │
     │                │           │                │
     │                ▼           ▼                │
     │          즉시 활성화   승인 요청 생성        │
     │                │           ├───────────────>│
     │                │           │                │ 승인 큐 확인
     │                │           │                │
     │<───────────────┘           │                │ 결정
     │ 로그인 가능                │                │
     │                            │<───────────────┤
     │                            │ 승인/거절      │
     │                            │                │
     │                      [승인 시]              │
     │                      POST /api/people       │
     │                      (신규 생성 옵션)       │
     │                            │                │
     │<───────────────────────────┤                │
     │ 활성화 알림                │                │
     │ 로그인 가능                │                │
```

---

## 주요 비즈니스 로직

### 이메일 정규화
```typescript
const normalizedEmail = email.toLowerCase().trim();
```

### 매칭 우선순위
1. `people.email` (주 이메일) - 최우선
2. `people.secondary_email` (보조 이메일)
3. 이름 + 전화번호 부분 일치 (향후 구현)
4. 일치 없음 → 관리자 승인 필요

### 로그인 시 상태 체크
```typescript
if (user.user_metadata.status !== 'active') {
  throw new ApiError(403, '계정이 아직 승인되지 않았습니다.');
}
```

---

## 향후 개선 사항
- [ ] 이메일 알림 시스템 (승인/거절 알림)
- [ ] 관리자 대시보드에 승인 대기 개수 배지
- [ ] 부분 매칭 시 유사도 점수 계산
- [ ] 승인 이력 조회 페이지
- [ ] 거절된 사용자 재신청 프로세스

