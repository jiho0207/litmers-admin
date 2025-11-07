import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { createPerson, listPeopleWithPermissions } from '@/lib/services/people';
import {
  personCreateSchema,
  personListQuerySchema,
} from '@/lib/validation/people';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsed = personListQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams)
    );

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid query parameters', parsed.error.flatten());
    }

    const peopleWithPermissions = await listPeopleWithPermissions(supabase, {
      role: parsed.data.role,
      active: parsed.data.active,
      search: parsed.data.search,
    });

    const people = peopleWithPermissions.map(({ permissions, ...rest }) => rest);

    return success({ data: people });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('people:get', error);
    return failure(500, 'Unexpected error');
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const body = await request.json();
    const parsed = personCreateSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const { name, email, role, contractType, annualSalary, skillStacks, active } = parsed.data;

    const personWithPermissions = await createPerson(supabase, {
      name,
      role,
      email,
      contract_type: contractType,
      annual_salary: annualSalary,
      skill_stacks: skillStacks ?? [],
      active: active ?? true,
    });

    const { permissions, ...person } = personWithPermissions;

    return success(person, { status: 201 });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('people:post', error);
    return failure(500, 'Unexpected error');
  }
}
