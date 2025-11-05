# 승인 시스템 마이그레이션 가이드

## 1. Supabase Dashboard에서 SQL 실행

### 방법 1: Supabase Dashboard UI 사용

1. **Supabase Dashboard** 접속: https://supabase.com/dashboard
2. **프로젝트 선택**: `pjvcfvucruqzorpqknrj`
3. **SQL Editor** 메뉴로 이동
4. **New Query** 클릭
5. 아래 SQL 복사 & 붙여넣기 후 **Run** 클릭

### 실행할 SQL

```sql
-- Add approval status enum
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected');

-- Add match type enum  
CREATE TYPE match_type AS ENUM ('exact_primary', 'exact_secondary', 'partial', 'no_match');

-- Create approvals table
CREATE TABLE IF NOT EXISTS public.approvals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  match_type match_type NOT NULL,
  candidate_people_ids UUID[] DEFAULT '{}',
  linked_person_id UUID REFERENCES public.people(id) ON DELETE SET NULL,
  status approval_status DEFAULT 'pending' NOT NULL,
  reviewed_by TEXT,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Add index for faster queries
CREATE INDEX idx_approvals_user ON public.approvals(user_id);
CREATE INDEX idx_approvals_status ON public.approvals(status);
CREATE INDEX idx_approvals_created ON public.approvals(created_at DESC);

-- Add trigger for updated_at
CREATE TRIGGER set_timestamp_approvals
  BEFORE UPDATE ON public.approvals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Grant permissions
GRANT ALL ON TABLE public.approvals TO anon;
GRANT ALL ON TABLE public.approvals TO authenticated;
GRANT ALL ON TABLE public.approvals TO service_role;

-- Add secondary_email and phone to people table
ALTER TABLE public.people ADD COLUMN IF NOT EXISTS secondary_email TEXT;
ALTER TABLE public.people ADD COLUMN IF NOT EXISTS phone TEXT;
```

---

## 2. 마이그레이션 확인

SQL 실행 후 다음 명령어로 확인:

```sql
-- 테이블 확인
SELECT * FROM public.approvals LIMIT 1;

-- people 테이블 컬럼 확인
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'people' 
AND column_name IN ('secondary_email', 'phone');
```

---

## 3. 테스트 데이터 삽입 (선택사항)

```sql
-- 테스트용 인력 데이터 (이메일 매칭 테스트용)
INSERT INTO public.people (name, role, contract_type, email, secondary_email, phone, active)
VALUES 
  ('홍길동', 'Dev', '정규직', 'hong@company.com', 'hong.gildong@gmail.com', '010-1234-5678', true),
  ('김철수', 'Designer', '계약직', 'kim@company.com', NULL, '010-2345-6789', true),
  ('이영희', 'PM', '정규직', 'lee@company.com', 'younghee@naver.com', '010-3456-7890', true);
```

---

## 4. API 테스트

마이그레이션 완료 후 Swagger UI에서 테스트:

### 테스트 시나리오 1: 즉시 승인 (Primary Email 일치)

```bash
POST /api/auth/signup
{
  "email": "hong@company.com",
  "password": "test123456",
  "fullName": "홍길동"
}

# 응답 확인:
# - status: "active"
# - matchType: "exact_primary"
# - session: { access_token: "..." }  // 바로 로그인 가능
```

### 테스트 시나리오 2: 승인 대기 (일치 없음)

```bash
POST /api/auth/signup
{
  "email": "newuser@gmail.com",
  "password": "test123456",
  "fullName": "신규유저"
}

# 응답 확인:
# - status: "pending_approval"
# - matchType: "no_match"
# - session: null  // 로그인 불가, 승인 대기
```

### 테스트 시나리오 3: 관리자 승인

```bash
# 1. Admin으로 로그인 (기존 admin 계정)
POST /api/auth/login
{
  "email": "admin@example.com",
  "password": "admin123456"
}

# 2. 승인 요청 목록 조회
GET /api/approvals
Authorization: Bearer {admin_access_token}

# 3. 승인 처리 (기존 인력과 연결)
POST /api/approvals/{approval_id}/approve
Authorization: Bearer {admin_access_token}
{
  "linkedPersonId": "{person_id}"
}

# 또는 신규 인력 생성
POST /api/approvals/{approval_id}/approve
Authorization: Bearer {admin_access_token}
{
  "createNewPerson": true,
  "newPersonData": {
    "name": "신규유저",
    "role": "Dev",
    "contractType": "프리랜서"
  }
}

# 4. 승인된 사용자 로그인 확인
POST /api/auth/login
{
  "email": "newuser@gmail.com",
  "password": "test123456"
}
# 이제 로그인 성공!
```

---

## 5. Swagger UI 접속

```
http://localhost:3000/api-docs
```

### 새로 추가된 API 태그:
- **Auth** - 회원가입, 로그인, 로그아웃
- **Approvals** - 승인 요청 관리

---

## 6. 트러블슈팅

### 오류: "relation public.approvals does not exist"
→ 마이그레이션 SQL을 다시 실행하세요.

### 오류: "column user_id does not exist in auth.users"
→ `user_id`는 auth.users의 id를 참조합니다. FK 제약조건은 제거되어 있습니다.

### 오류: "type approval_status already exists"
→ 정상입니다. `CREATE TYPE ... IF NOT EXISTS`를 사용하지 않아서 발생할 수 있습니다.

### 로그인 시 403 에러
→ 사용자의 `user_metadata.status`가 `active`가 아닙니다. 관리자가 승인해야 합니다.

---

## 7. 롤백 (필요 시)

```sql
-- 테이블 및 타입 삭제
DROP TABLE IF EXISTS public.approvals CASCADE;
DROP TYPE IF EXISTS approval_status CASCADE;
DROP TYPE IF EXISTS match_type CASCADE;

-- people 테이블 컬럼 제거
ALTER TABLE public.people DROP COLUMN IF EXISTS secondary_email;
ALTER TABLE public.people DROP COLUMN IF EXISTS phone;
```

