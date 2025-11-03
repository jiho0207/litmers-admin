# Admin system development

*Automatically synced with your [v0.app](https://v0.app) deployments*

[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/litmers-project/v0-admin-system-development)
[![Built with v0](https://img.shields.io/badge/Built%20with-v0.app-black?style=for-the-badge)](https://v0.app/chat/cuB9YH6QGwo)

## Overview

This repository will stay in sync with your deployed chats on [v0.app](https://v0.app).
Any changes you make to your deployed app will be automatically pushed to this repository from [v0.app](https://v0.app).

## Deployment

Your project is live at:

**[https://vercel.com/litmers-project/v0-admin-system-development](https://vercel.com/litmers-project/v0-admin-system-development)**

## Build your app

Continue building your app on:

**[https://v0.app/chat/cuB9YH6QGwo](https://v0.app/chat/cuB9YH6QGwo)**

## How It Works

1. Create and modify your project using [v0.app](https://v0.app)
2. Deploy your chats from the v0 interface
3. Changes are automatically pushed to this repository
4. Vercel deploys the latest version from this repository

## Supabase Setup

### Environment variables

Create `.env.local` (not committed) and set the Supabase project credentials:

```
NEXT_PUBLIC_SUPABASE_URL=https://pjvcfvucruqzorpqknrj.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBqdmNmdnVjcnVxem9ycHFrbnJqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mzg4NDIzNDksImV4cCI6MjA1NDQxODM0OX0.pN6J1au3SKi0Izs6nu3nJwHF6McpN2rHlIwsoeIXKeM
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBqdmNmdnVjcnVxem9ycHFrbnJqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczODg0MjM0OSwiZXhwIjoyMDU0NDE4MzQ5fQ.aZnV8T8v6CUIgq-pHmbDcZoCcEZ713CUfUuMz9kMVFQ
```

> ⚠️ The service role key is sensitive; keep it server-side only and out of client bundles.

### Database migrations & seed data

We track schema in `supabase/migrations/`. To apply the latest schema to the linked Supabase project:

```
npm install -g supabase
supabase login
supabase link --project-ref pjvcfvucruqzorpqknrj
supabase db push
supabase db seed --file supabase/seed/20241102_seed_core_data.sql
```

The migration creates the core tables (`users`, `projects`, `tasks`, and placeholder `payments`) along with enum types, indexes, and timestamp triggers. The seed script promotes existing auth users into `public.users` and materialises sample projects/tasks when possible.

See `docs/schema-overview.md` for the latest schema snapshot summary, refresh instructions, and notes about generating new migrations (placeholder files were removed after syncing with the live database). Row Level Security is not yet enabled in the live database; policies will be introduced in upcoming steps alongside dedicated KPI/materialized views.

Refer to `docs/api-plan.md` for a beginner-friendly checklist of every planned API/Edge Function, including endpoint paths, required payloads, expected responses, and role-based access notes.

### API testing & documentation

- `/api/openapi` – 최신 OpenAPI 스펙(JSON)
- `/api-docs` – Swagger UI (브라우저에서 토큰 복사 후 Try it out 가능)
- `docs/api-tests/README.md` – REST Client/Thunder Client에서 사용할 수 있는 `.http` 스크립트와 토큰 발급 가이드 (`companies`, `people`, `contracts`, `projects` 등)
- 새 마이그레이션 `20251103_add_person_permissions.sql`은 `person_permissions` 테이블을 추가해 사용자별 기능 토글(개인 작업, 프로젝트/비용, 고객사/인력/대시보드/설정 메뉴 노출)을 관리합니다.
