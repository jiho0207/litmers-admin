import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { isApiError, ApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { createCompany, listCompanies } from '@/lib/services/companies';
import { companyCreateSchema, companyListQuerySchema } from '@/lib/validation/companies';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsed = companyListQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid query parameters', parsed.error.flatten());
    }

    const { data, total } = await listCompanies(supabase, parsed.data);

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

    console.error('companies:get', error);
    return failure(500, 'Unexpected error');
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const body = await request.json();
    const parsed = companyCreateSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const company = await createCompany(supabase, parsed.data);

    return success(company, { status: 201 });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('companies:post', error);
    return failure(500, 'Unexpected error');
  }
}

