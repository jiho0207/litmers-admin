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

## Supabase integration

- Provide `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_PROJECT_ID` in your `.env*` files.
- Use `lib/supabase/client.ts` for browser components (`getBrowserSupabaseClient`) and `lib/supabase/server.ts` (`createScopedServerClient`, `getServiceSupabaseClient`) within server actions or routes.
- Protect routes with `withSupabaseAuth` / `enforceAuthenticatedRoute` from `lib/supabase/middleware.ts`.
- Regenerate typed database definitions with `pnpm supabase:types` after authenticating the Supabase CLI (`supabase login`) and ensuring `SUPABASE_PROJECT_ID` is set. This command writes to `lib/supabase/types.gen.ts`.
