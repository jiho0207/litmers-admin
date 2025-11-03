import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import {
  companyContactIdParamSchema,
  companyContactUpdateSchema,
  companyIdParamSchema,
} from '@/lib/validation/companies';
import {
  deleteCompanyContact,
  getCompanyContactById,
  updateCompanyContact,
} from '@/lib/services/companies';

export const dynamic = 'force-dynamic';

const paramsSchema = companyIdParamSchema.merge(companyContactIdParamSchema);

export async function PUT(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsedParams = paramsSchema.safeParse(context.params);
    if (!parsedParams.success) {
      throw new ApiError(400, 'Invalid path parameters', parsedParams.error.flatten());
    }

    const existing = await getCompanyContactById(
      supabase,
      parsedParams.data.contactId,
      parsedParams.data.companyId
    );

    const payload = await request.json();
    const parsedBody = companyContactUpdateSchema.safeParse(payload);
    if (!parsedBody.success) {
      throw new ApiError(400, 'Invalid payload', parsedBody.error.flatten());
    }

    const updated = await updateCompanyContact(supabase, existing.id, parsedBody.data);

    return success(updated);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('company-contacts:put:id', error);
    return failure(500, 'Unexpected error');
  }
}

export async function DELETE(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsedParams = paramsSchema.safeParse(context.params);
    if (!parsedParams.success) {
      throw new ApiError(400, 'Invalid path parameters', parsedParams.error.flatten());
    }

    await getCompanyContactById(
      supabase,
      parsedParams.data.contactId,
      parsedParams.data.companyId
    );

    await deleteCompanyContact(supabase, parsedParams.data.contactId);

    return success({ success: true });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('company-contacts:delete:id', error);
    return failure(500, 'Unexpected error');
  }
}

