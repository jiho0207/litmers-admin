-- Supabase Dashboard → SQL Editor에서 실행

-- 1. 기존에 생성된 admin 계정을 활성화 (이미 회원가입했다면)
-- user_id를 실제 값으로 교체하세요
UPDATE auth.users
SET 
  raw_user_meta_data = jsonb_set(
    raw_user_meta_data, 
    '{status}', 
    '"active"'
  ),
  raw_user_meta_data = jsonb_set(
    raw_user_meta_data, 
    '{role}', 
    '"admin"'
  ),
  email_confirmed_at = NOW(),
  confirmed_at = NOW()
WHERE email = 'admin@litmers.com';

-- 2. 또는 완전히 새로운 admin 계정 생성
-- (위에서 활성화가 안되면 이 방법 사용)
-- Note: password는 bcrypt로 해시되어야 하므로 Dashboard UI 사용 권장

