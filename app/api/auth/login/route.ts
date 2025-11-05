import { NextRequest } from 'next/server';

import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { createClient } from '@supabase/supabase-js';
import { loginSchema } from '@/lib/validation/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const { email, password } = parsed.data;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      throw new ApiError(500, 'Supabase configuration missing');
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new ApiError(401, 'Invalid credentials');
    }

    if (!data.user || !data.session) {
      throw new ApiError(500, 'Failed to sign in');
    }

    // Check user status
    const userStatus = data.user.user_metadata?.status || 'pending_approval';
    if (userStatus !== 'active') {
      // Sign out the user immediately
      await supabase.auth.signOut();
      throw new ApiError(
        403,
        '계정이 아직 승인되지 않았습니다. 관리자 승인을 기다려주세요.'
      );
    }

    return success({
      user: {
        id: data.user.id,
        email: data.user.email!,
        user_metadata: {
          full_name: data.user.user_metadata?.full_name || '',
          role: data.user.user_metadata?.role || 'member',
          status: data.user.user_metadata?.status || 'active',
          person_id: data.user.user_metadata?.person_id,
        },
      },
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
        user: {
          id: data.user.id,
          email: data.user.email!,
          user_metadata: {
            full_name: data.user.user_metadata?.full_name || '',
            role: data.user.user_metadata?.role || 'member',
            status: data.user.user_metadata?.status || 'active',
            person_id: data.user.user_metadata?.person_id,
          },
        },
      },
    });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('auth:login', error);
    return failure(500, 'Unexpected error');
  }
}

