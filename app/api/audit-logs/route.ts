import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { listAuditLogs } from '@/lib/services/audit-logs';
import { auditLogQuerySchema } from '@/lib/validation/settings';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireAdmin(profile);

    const parsed = auditLogQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams)
    );

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid query parameters', parsed.error.flatten());
    }

    const { data, total } = await listAuditLogs(supabase, parsed.data);

    return success({
      data,
      pagination: {
        total,
        limit: parsed.data.limit ?? 50,
        offset: parsed.data.offset ?? 0,
      },
    });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('audit-logs:get', error);
    return failure(500, 'Unexpected error');
  }
}

