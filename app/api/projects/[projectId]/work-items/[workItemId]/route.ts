import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import {
  deleteWorkItem,
  updateWorkItem,
} from '@/lib/services/projects';
import {
  projectIdParamSchema,
  workItemIdParamSchema,
  workItemUpdateSchema,
} from '@/lib/validation/projects';

export const dynamic = 'force-dynamic';

const paramsSchema = projectIdParamSchema.merge(workItemIdParamSchema);

export async function PUT(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);
    const payload = await request.json();
    const parsed = workItemUpdateSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const workItem = await updateWorkItem(supabase, params.projectId, params.workItemId, {
      assignee_id: parsed.data.assigneeId,
      role: parsed.data.role,
      title: parsed.data.title,
      memo: parsed.data.memo,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate,
      workload_pct: parsed.data.workloadPct,
    });

    return success(workItem);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('projects:work-items:put', error);
    return failure(500, 'Unexpected error');
  }
}

export async function DELETE(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);

    await deleteWorkItem(supabase, params.projectId, params.workItemId);

    return success({ success: true });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('projects:work-items:delete', error);
    return failure(500, 'Unexpected error');
  }
}

const parseParams = (params: unknown) => {
  const parsed = paramsSchema.safeParse(params);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid path parameters', parsed.error.flatten());
  }

  return parsed.data;
};

