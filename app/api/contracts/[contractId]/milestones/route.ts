import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { createMilestone, getContractById } from '@/lib/services/contracts';
import {
  contractIdParamSchema,
  milestoneCreateSchema,
} from '@/lib/validation/contracts';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);

    // Ensure contract exists
    await getContractById(supabase, params.contractId);

    const payload = await request.json();
    const parsed = milestoneCreateSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const milestone = await createMilestone(supabase, params.contractId, {
      kind: parsed.data.kind,
      due_date: parsed.data.dueDate,
      amount: parsed.data.amount,
      paid: parsed.data.paid ?? false,
      paid_date: parsed.data.paidDate ?? null,
      memo: parsed.data.memo ?? null,
    });

    return success(milestone, { status: 201 });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('contracts:milestones:post', error);
    return failure(500, 'Unexpected error');
  }
}

const parseParams = (params: unknown) => {
  const parsed = contractIdParamSchema.safeParse(params);
  if (!parsed.success) {
    throw new ApiError(400, 'Invalid contract id', parsed.error.flatten());
  }

  return parsed.data;
};

