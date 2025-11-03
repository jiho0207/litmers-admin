# API Manual Test Guide

이 디렉터리는 새로 구현한 Next.js API를 손쉽게 시험해 볼 수 있도록 `*.http` 파일과 절차를 제공합니다. VS Code의 REST Client 확장이나 [Thunder Client](https://www.thunderclient.com/)와 같은 도구에서 그대로 사용할 수 있습니다.

## 1. 액세스 토큰 발급 (Bearer)

API는 Supabase 세션 쿠키 또는 `Authorization: Bearer <access_token>` 헤더를 사용합니다. CLI나 HTTP 요청으로 아래와 같이 액세스 토큰을 발급받을 수 있습니다.

```bash
curl "https://pjvcfvucruqzorpqknrj.supabase.co/auth/v1/token?grant_type=password" \
  -H "apikey: $NEXT_PUBLIC_SUPABASE_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"YOUR_EMAIL","password":"YOUR_PASSWORD"}'
```

응답 JSON의 `access_token` 값을 복사해 환경 변수나 REST Client 변수에 저장합니다.

> 개발 단계에서는 Supabase 대시보드 → Authentication → Users에서 테스트 계정을 만들 수 있습니다. `user_metadata.role`에 `admin` / `manager` / `member` 값을 입력하면 API 권한 검증에 반영됩니다.

## 2. 요청 실행하기

1. `docs/api-tests/companies.http` 파일을 열고 상단 변수 `@baseUrl`, `@token` 값을 본인 환경에 맞게 수정합니다.
2. 각 요청 블록(예: `### List companies`) 위에 커서를 놓고 “Send Request”를 실행하면 응답을 확인할 수 있습니다.
3. 인력 API는 `docs/api-tests/people.http`, 계약/마일스톤 API는 `docs/api-tests/contracts.http`, 프로젝트 API는 `docs/api-tests/projects.http`, 설정/감사 로그 API는 `docs/api-tests/settings.http`, `docs/api-tests/audit-logs.http` 파일을 사용하세요.
4. Postman, Bruno 등 다른 도구를 사용한다면 `.http` 파일 내용을 그대로 복사해도 됩니다.

## 3. 새 API가 추가될 때

- 해당 엔드포인트가 완료되면 같은 형식의 `*.http` 파일을 추가해 주세요.
- 테스트 절차가 변하거나 선행 조건이 생기면 이 README에 단계별로 업데이트합니다.

Happy testing! :)

