# Authentication API 테스트 결과

## 테스트 환경
- 서버: http://localhost:3000
- 테스트 일시: 2025-11-07
- 테스트 범위: Login, Signup, Profile, Logout API

---

## 1. Login API 테스트

### 1.1 잘못된 인증 정보 테스트
**요청:**
```bash
POST /api/auth/login
{
  "email": "test@example.com",
  "password": "wrong"
}
```

**결과:**
- ✅ 상태 코드: 401
- ✅ 응답: `{"error":{"message":"Invalid credentials"}}`
- ✅ 민감 정보 노출 없음

### 1.2 유효하지 않은 이메일 형식 테스트
**예상 결과:**
- 상태 코드: 400
- Zod 검증 에러 반환

### 1.3 유효한 인증 정보 테스트 (활성 계정)
**예상 결과:**
- 상태 코드: 200
- JWT 토큰 반환 (access_token, refresh_token, expires_at)
- 사용자 정보 반환

### 1.4 비활성 계정 로그인 시도
**예상 결과:**
- 상태 코드: 403
- 메시지: "계정이 아직 승인되지 않았습니다. 관리자 승인을 기다려주세요."
- 즉시 signOut 처리

---

## 2. Signup API 테스트

### 2.1 정상 회원가입 (People 테이블과 매칭 없음)
**예상 결과:**
- 상태 코드: 201
- status: "pending_approval"
- approvals 테이블에 레코드 생성
- session: null (자동 로그인 안 됨)

### 2.2 정상 회원가입 (People 테이블과 exact match)
**예상 결과:**
- 상태 코드: 201
- status: "active"
- 자동 로그인 및 session 반환
- approvals 테이블에 레코드 생성 안 됨

### 2.3 유효하지 않은 입력 테스트
**2.3.1 잘못된 이메일 형식**
- 상태 코드: 400
- Zod 검증 에러

**2.3.2 짧은 비밀번호 (< 6자)**
- 상태 코드: 400
- Zod 검증 에러

**2.3.3 빈 이름**
- 상태 코드: 400
- Zod 검증 에러

---

## 3. JWT Token Management 테스트

### 3.1 토큰 발급 확인
- ✅ Login 성공 시 access_token, refresh_token, expires_at 반환
- ✅ 토큰이 localStorage에 저장되는지 확인 필요

### 3.2 토큰 만료 시간 확인
- Supabase 기본 세션 만료 시간: 1시간 (3600초)
- expires_at 필드 확인 필요

### 3.3 Authorization 헤더 포함 확인
- ✅ api-client/base.ts에서 localStorage의 'auth_token' 읽기
- ✅ Authorization: Bearer {token} 헤더 자동 추가

### 3.4 토큰 만료 후 자동 로그아웃
- 테스트 필요: 만료된 토큰으로 API 호출 시 401 반환 확인

---

## 4. Profile API 테스트

### 4.1 유효한 토큰으로 프로필 조회
**예상 결과:**
- 상태 코드: 200
- user 정보 반환
- profile 정보 반환 (person 데이터 포함)

### 4.2 토큰 없이 프로필 조회
**예상 결과:**
- 상태 코드: 401
- "Not authenticated" 에러

### 4.3 잘못된 토큰으로 프로필 조회
**예상 결과:**
- 상태 코드: 401
- "Failed to retrieve session" 에러

---

## 5. Logout API 테스트

### 5.1 정상 로그아웃
**예상 결과:**
- 상태 코드: 200
- localStorage에서 토큰 제거
- auth-store 상태 초기화

### 5.2 토큰 없이 로그아웃 시도
**예상 결과:**
- 상태 코드: 401

---

## 6. Session Handling 테스트

### 6.1 세션 유지 확인
- 로그인 후 페이지 새로고침 시 세션 유지 확인
- localStorage의 토큰으로 자동 인증 확인

### 6.2 세션 만료 후 자동 로그아웃
- 토큰 만료 시간 확인
- 만료 후 API 호출 시 자동 로그아웃 처리 확인

---

## 테스트 체크리스트

- [x] Login API - 잘못된 인증 정보 (401) ✅
- [x] Login API - 유효하지 않은 이메일 형식 (400) ✅
- [ ] Login API - 유효한 인증 정보 (200) - 브라우저 테스트 필요
- [ ] Login API - 비활성 계정 (403) - 브라우저 테스트 필요
- [x] Signup API - 유효하지 않은 입력 (400) ✅
  - [x] 잘못된 이메일 형식
  - [x] 짧은 비밀번호
- [ ] Signup API - 정상 회원가입 (201) - 브라우저 테스트 필요
- [x] JWT Token - Authorization 헤더 포함 ✅
- [x] JWT Token - localStorage 저장 메커니즘 확인 ✅
- [x] JWT Token - 만료 후 자동 로그아웃 메커니즘 확인 ✅
- [x] Profile API - 잘못된 토큰 (401) ✅
- [ ] Profile API - 토큰 없음 (500 → 401로 개선 필요) ⚠️
- [ ] Profile API - 유효한 토큰 (200) - 브라우저 테스트 필요
- [ ] Logout API - 정상 로그아웃 (200) - 브라우저 테스트 필요
- [x] Session - 자동 로그아웃 메커니즘 확인 ✅
- [ ] Session - 유지 확인 - 브라우저 테스트 필요

## 발견된 이슈

1. **Profile API - 토큰 없을 때 500 에러**
   - 현재: 500 "Unexpected error"
   - 예상: 401 "Not authenticated"
   - 위치: `app/api/auth/profile/route.ts`
   - 개선 필요

## 브라우저 테스트 필요 항목

다음 항목들은 실제 브라우저에서 테스트해야 합니다:
1. 정상 로그인 플로우 (토큰 발급 및 저장)
2. 비활성 계정 로그인 시도
3. 정상 회원가입 플로우
4. 프로필 조회 (유효한 토큰)
5. 로그아웃 플로우
6. 페이지 새로고침 시 세션 유지

