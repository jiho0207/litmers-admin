import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { deleteProject, getProjectById, updateProject } from '@/lib/services/projects';
import { projectIdParamSchema, projectUpdateSchema } from '@/lib/validation/projects';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);

    const project = await getProjectById(supabase, params.projectId);

    return success(project);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('projects:get:id', error);
    return failure(500, 'Unexpected error');
  }
}

export async function PUT(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);
    const payload = await request.json();
    const parsed = projectUpdateSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const project = await updateProject(supabase, params.projectId, {
      contract_id: parsed.data.contractId,
      name: parsed.data.name,
      status: parsed.data.status,
    });

    return success(project);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('projects:put:id', error);
    return failure(500, 'Unexpected error');
  }
}

export async function DELETE(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireAdmin(profile);

    const params = parseParams(context.params);

    await deleteProject(supabase, params.projectId);

    return success({ success: true });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('projects:delete:id', error);
    return failure(500, 'Unexpected error');
  }
}

const parseParams = (params: unknown) => {
  const parsed = projectIdParamSchema.safeParse(params);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid project id', parsed.error.flatten());
  }

  return parsed.data;
};

