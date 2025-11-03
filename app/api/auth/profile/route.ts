import { NextRequest } from 'next/server';

import { getAuthContext } from '@/lib/api/auth';
import { isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { authUser, profile } = await getAuthContext({ request });

    return success({
      user: {
        id: authUser.id,
        email: authUser.email,
        lastSignInAt: authUser.last_sign_in_at,
        factors: authUser.factors,
      },
      profile,
    });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('profile:get', error);
    return failure(500, 'Unexpected error');
  }
}

