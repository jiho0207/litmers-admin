import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { createWorkItem, getProjectById } from '@/lib/services/projects';
import { projectIdParamSchema, workItemCreateSchema } from '@/lib/validation/projects';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);

    // ensure project exists
    await getProjectById(supabase, params.projectId);

    const payload = await request.json();
    const parsed = workItemCreateSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const workItem = await createWorkItem(supabase, params.projectId, {
      assignee_id: parsed.data.assigneeId,
      role: parsed.data.role,
      title: parsed.data.title,
      memo: parsed.data.memo ?? null,
      start_date: parsed.data.startDate ?? null,
      end_date: parsed.data.endDate ?? null,
      workload_pct: parsed.data.workloadPct ?? null,
    });

    return success(workItem, { status: 201 });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('projects:work-items:post', error);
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

