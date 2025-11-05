# 승인 시스템 디버깅 가이드

## 1. 관리자 계정 확인

Supabase SQL Editor에서 실행:

```sql
-- 관리자 계정 확인
SELECT 
  id,
  email,
  raw_user_meta_data->>'role' as role,
  raw_user_meta_data->>'status' as status,
  email_confirmed_at,
  created_at
FROM auth.users
WHERE email = 'admin@litmers.com';
```

예상 결과:
- `role`: "admin"
- `status`: "active"
- `email_confirmed_at`: NOT NULL

## 2. Approvals 테이블 확인

```sql
-- 승인 대기 중인 요청 확인
SELECT * FROM public.approvals WHERE status = 'pending';
```

## 3. 테스트 회원가입 요청 생성

Swagger UI나 `.http` 파일에서:

```http
POST http://localhost:3000/api/auth/signup
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "test123456",
  "fullName": "테스트 사용자",
  "role": "PM",
  "skillStacks": ["React", "TypeScript"]
}
```

## 4. 로그인 테스트

```http
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "admin@litmers.com",
  "password": "admin123456"
}
```

응답에서 `access_token`을 복사하여 다음 요청에 사용.

## 5. Approvals API 직접 테스트

```http
GET http://localhost:3000/api/approvals
Authorization: Bearer YOUR_ACCESS_TOKEN_HERE
```

## 6. 브라우저 콘솔 확인

1. 개발자 도구 열기 (F12)
2. Console 탭 확인
3. Network 탭에서 `/api/approvals` 요청 확인
   - Status Code
   - Response 내용
   - Request Headers (Authorization 포함 여부)

## 7. LocalStorage 확인

브라우저 Console에서:

```javascript
// 토큰 확인
localStorage.getItem('auth_token')

// 사용자 정보 확인
localStorage.getItem('auth_user')
```

