import { NextRequest } from 'next/server';

import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { signupSchema } from '@/lib/validation/auth';

export const dynamic = 'force-dynamic';

type MatchType = 'exact_primary' | 'exact_secondary' | 'partial' | 'no_match';
type UserStatus = 'active' | 'pending_approval' | 'needs_review' | 'rejected';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const { email, password, fullName, phone } = parsed.data;
    const supabase = getSupabaseAdminClient();

    // Step 1: Check for existing people with matching email
    const { data: people, error: peopleError } = await supabase
      .from('people')
      .select('*')
      .or(`email.eq.${email},secondary_email.eq.${email}`)
      .eq('active', true);

    if (peopleError) {
      console.error('Error checking people:', peopleError);
    }

    let matchType: MatchType = 'no_match';
    let candidateIds: string[] = [];
    let userStatus: UserStatus = 'pending_approval';
    let linkedPersonId: string | null = null;

    // Step 2: Determine match type
    if (people && people.length > 0) {
      const exactPrimary = people.find((p) => p.email?.toLowerCase() === email);
      const exactSecondary = people.find((p) => p.secondary_email?.toLowerCase() === email);

      if (exactPrimary) {
        matchType = 'exact_primary';
        userStatus = 'active';
        linkedPersonId = exactPrimary.id;
      } else if (exactSecondary) {
        matchType = 'exact_secondary';
        userStatus = 'active';
        linkedPersonId = exactSecondary.id;
      } else if (people.length > 1) {
        // Multiple partial matches
        matchType = 'partial';
        userStatus = 'needs_review';
        candidateIds = people.map((p) => p.id);
      } else if (people.length === 1) {
        // Single partial match
        matchType = 'partial';
        userStatus = 'needs_review';
        candidateIds = [people[0].id];
      }
    }

    // Step 3: Create user with admin client
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
        phone: phone || null,
        role: 'member',
        status: userStatus,
        person_id: linkedPersonId,
      },
    });

    if (error) {
      throw new ApiError(400, error.message);
    }

    if (!data.user) {
      throw new ApiError(500, 'Failed to create user');
    }

    // Step 4: Create approval record if not auto-approved
    if (userStatus !== 'active') {
      const { error: approvalError } = await supabase.from('approvals').insert({
        user_id: data.user.id,
        match_type: matchType,
        candidate_people_ids: candidateIds,
        linked_person_id: linkedPersonId,
        status: 'pending',
      });

      if (approvalError) {
        console.error('Failed to create approval:', approvalError);
      }
    }

    // Step 5: Sign in user if active
    let sessionData = null;
    if (userStatus === 'active') {
      const { data: signInData } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      sessionData = signInData?.session;
    }

    return success(
      {
        user: {
          id: data.user.id,
          email: data.user.email,
          fullName: data.user.user_metadata?.full_name,
          status: userStatus,
          matchType,
        },
        session: sessionData
          ? {
              access_token: sessionData.access_token,
              refresh_token: sessionData.refresh_token,
              expires_at: sessionData.expires_at,
            }
          : null,
        message:
          userStatus === 'active'
            ? '회원가입이 완료되었습니다.'
            : '회원가입 신청이 접수되었습니다. 관리자 승인 후 로그인 가능합니다.',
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

