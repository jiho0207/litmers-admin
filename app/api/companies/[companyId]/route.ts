import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { deleteCompany, getCompanyById, updateCompany } from '@/lib/services/companies';
import { companyIdParamSchema, companyUpdateSchema } from '@/lib/validation/companies';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsedParams = companyIdParamSchema.safeParse(context.params);
    if (!parsedParams.success) {
      throw new ApiError(400, 'Invalid company id', parsedParams.error.flatten());
    }

    const company = await getCompanyById(supabase, parsedParams.data.companyId);

    return success(company);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('companies:get:id', error);
    return failure(500, 'Unexpected error');
  }
}

export async function PUT(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsedParams = companyIdParamSchema.safeParse(context.params);
    if (!parsedParams.success) {
      throw new ApiError(400, 'Invalid company id', parsedParams.error.flatten());
    }

    const payload = await request.json();
    const parsedBody = companyUpdateSchema.safeParse(payload);
    if (!parsedBody.success) {
      throw new ApiError(400, 'Invalid payload', parsedBody.error.flatten());
    }

    const company = await updateCompany(supabase, parsedParams.data.companyId, parsedBody.data);

    return success(company);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('companies:put:id', error);
    return failure(500, 'Unexpected error');
  }
}

export async function DELETE(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireAdmin(profile);

    const parsedParams = companyIdParamSchema.safeParse(context.params);
    if (!parsedParams.success) {
      throw new ApiError(400, 'Invalid company id', parsedParams.error.flatten());
    }

    await deleteCompany(supabase, parsedParams.data.companyId);

    return success({ success: true });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('companies:delete:id', error);
    return failure(500, 'Unexpected error');
  }
}

