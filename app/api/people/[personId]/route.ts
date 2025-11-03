import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { deactivatePerson, getPersonWithPermissions, updatePerson } from '@/lib/services/people';
import { personIdParamSchema, personUpdateSchema } from '@/lib/validation/people';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);

    const person = await getPersonWithPermissions(supabase, params.personId);

    return success(person);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('people:get:id', error);
    return failure(500, 'Unexpected error');
  }
}

export async function PUT(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);
    const payload = await request.json();
    const parsedBody = personUpdateSchema.safeParse(payload);

    if (!parsedBody.success) {
      throw new ApiError(400, 'Invalid payload', parsedBody.error.flatten());
    }

    const changes = parsedBody.data;

    const person = await updatePerson(supabase, params.personId, {
      name: changes.name,
      role: changes.role,
      contract_type: changes.contractType,
      annual_salary: changes.annualSalary,
      active: changes.active,
      skill_stacks: changes.skillStacks,
    });

    return success(person);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('people:put:id', error);
    return failure(500, 'Unexpected error');
  }
}

export async function DELETE(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireAdmin(profile);

    const params = parseParams(context.params);

    await deactivatePerson(supabase, params.personId);

    return success({ success: true });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('people:delete:id', error);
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

