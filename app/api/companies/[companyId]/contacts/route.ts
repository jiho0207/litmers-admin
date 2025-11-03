import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import {
  companyContactCreateSchema,
  companyIdParamSchema,
} from '@/lib/validation/companies';
import { createCompanyContact, listCompanyContacts } from '@/lib/services/companies';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsedParams = companyIdParamSchema.safeParse(context.params);
    if (!parsedParams.success) {
      throw new ApiError(400, 'Invalid company id', parsedParams.error.flatten());
    }

    const contacts = await listCompanyContacts(supabase, parsedParams.data.companyId);

    return success({ data: contacts });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('company-contacts:get', error);
    return failure(500, 'Unexpected error');
  }
}

export async function POST(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsedParams = companyIdParamSchema.safeParse(context.params);
    if (!parsedParams.success) {
      throw new ApiError(400, 'Invalid company id', parsedParams.error.flatten());
    }

    const payload = await request.json();
    const parsedBody = companyContactCreateSchema.safeParse(payload);
    if (!parsedBody.success) {
      throw new ApiError(400, 'Invalid payload', parsedBody.error.flatten());
    }

    const contact = await createCompanyContact(supabase, {
      ...parsedBody.data,
      company_id: parsedParams.data.companyId,
    });

    return success(contact, { status: 201 });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('company-contacts:post', error);
    return failure(500, 'Unexpected error');
  }
}

