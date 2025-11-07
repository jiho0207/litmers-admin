import { NextRequest } from 'next/server';

import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { signupSchema } from '@/lib/validation/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const { email, password, fullName, phone } = parsed.data;
    const supabase = getSupabaseAdminClient();

    // Create user with pending_approval status - all signups require admin approval
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone: phone || null,
        role: 'member',
        status: 'pending_approval',
        person_id: null,
      },
    });

    if (error) {
      throw new ApiError(400, error.message);
    }

    if (!data.user) {
      throw new ApiError(500, 'Failed to create user');
    }

    // Create approval record for admin review
    const { error: approvalError } = await supabase.from('approvals').insert({
      user_id: data.user.id,
      candidate_people_ids: [],
      linked_person_id: null,
      status: 'pending_approval',
    });

    if (approvalError) {
      console.error('Failed to create approval:', approvalError);
      // Don't fail the signup if approval record creation fails
      // The user is still created and can be approved manually
    }

    return success(
      {
        user: {
          id: data.user.id,
          email: data.user.email,
          fullName: data.user.user_metadata?.full_name,
          status: 'pending_approval',
        },
        session: null,
        message: '회원가입 신청이 접수되었습니다. 관리자 승인 후 로그인 가능합니다.',
      },
      { status: 201 }
    );
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('auth:signup', error);
    return failure(500, 'Unexpected error');
  }
}

