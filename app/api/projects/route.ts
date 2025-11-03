import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { createProject, listProjects } from '@/lib/services/projects';
import {
  projectCreateSchema,
  projectListQuerySchema,
} from '@/lib/validation/projects';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsed = projectListQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams)
    );

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid query parameters', parsed.error.flatten());
    }

    const { data, total } = await listProjects(supabase, {
      status: parsed.data.status,
      contractId: parsed.data.contractId,
      assigneeId: parsed.data.assigneeId,
      search: parsed.data.search,
      limit: parsed.data.limit,
      offset: parsed.data.offset,
    });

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

    console.error('projects:get', error);
    return failure(500, 'Unexpected error');
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const body = await request.json();
    const parsed = projectCreateSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const project = await createProject(supabase, {
      contract_id: parsed.data.contractId,
      name: parsed.data.name,
      status: parsed.data.status ?? '계획',
    });

    return success(project, { status: 201 });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('projects:post', error);
    return failure(500, 'Unexpected error');
  }
}

