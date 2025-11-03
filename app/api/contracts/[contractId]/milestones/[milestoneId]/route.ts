import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import {
  deleteMilestone,
  updateMilestone,
} from '@/lib/services/contracts';
import {
  contractIdParamSchema,
  milestoneIdParamSchema,
  milestoneUpdateSchema,
} from '@/lib/validation/contracts';

export const dynamic = 'force-dynamic';

const paramsSchema = contractIdParamSchema.merge(milestoneIdParamSchema);

export async function PUT(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);
    const payload = await request.json();
    const parsed = milestoneUpdateSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const milestone = await updateMilestone(
      supabase,
      params.contractId,
      params.milestoneId,
      {
        kind: parsed.data.kind,
        due_date: parsed.data.dueDate,
        amount: parsed.data.amount,
        paid: parsed.data.paid,
        paid_date: parsed.data.paidDate,
        memo: parsed.data.memo,
      }
    );

    return success(milestone);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('contracts:milestones:put', error);
    return failure(500, 'Unexpected error');
  }
}

export async function DELETE(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);

    await deleteMilestone(supabase, params.contractId, params.milestoneId);

    return success({ success: true });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('contracts:milestones:delete', error);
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

