import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { getPersonWithPermissions, upsertPersonPermissions } from '@/lib/services/people';
import {
  personIdParamSchema,
  personPermissionsSchema,
  personPermissionsUpdateSchema,
} from '@/lib/validation/people';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);

    await getPersonWithPermissions(supabase, params.personId);

    const payload = await request.json();
    const parsed = personPermissionsSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const created = await upsertPersonPermissions(supabase, params.personId, parsed.data);

    return success({ permissions: created }, { status: 201 });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('people:post:permissions', error);
    return failure(500, 'Unexpected error');
  }
}

export async function PUT(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);

    await getPersonWithPermissions(supabase, params.personId);

    const payload = await request.json();
    const parsed = personPermissionsUpdateSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const updated = await upsertPersonPermissions(supabase, params.personId, parsed.data);

    return success({ permissions: updated });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('people:put:permissions', error);
    return failure(500, 'Unexpected error');
  }
}

const parseParams = (params: unknown) => {
  const parsed = personIdParamSchema.safeParse(params);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid person id', parsed.error.flatten());
  }

  return parsed.data;
};
