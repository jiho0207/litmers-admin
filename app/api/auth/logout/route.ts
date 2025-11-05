import { NextRequest } from 'next/server';

import { getAuthContext } from '@/lib/api/auth';
import { isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { supabase } = await getAuthContext({ request });

    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }

    return success({ message: 'Logged out successfully' });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('auth:logout', error);
    return failure(500, 'Unexpected error');
  }
}

