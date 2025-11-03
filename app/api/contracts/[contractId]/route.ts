import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { deleteContract, getContractById, updateContract } from '@/lib/services/contracts';
import {
  contractIdParamSchema,
  contractUpdateSchema,
} from '@/lib/validation/contracts';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);

    const contract = await getContractById(supabase, params.contractId);

    return success(contract);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('contracts:get:id', error);
    return failure(500, 'Unexpected error');
  }
}

export async function PUT(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const params = parseParams(context.params);
    const payload = await request.json();
    const parsed = contractUpdateSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const changes = parsed.data;

    const contract = await updateContract(supabase, params.contractId, {
      company_id: changes.companyId,
      sales_owner_id: changes.salesOwnerId,
      pm_owner_id: changes.pmOwnerId,
      project_name: changes.projectName,
      category: changes.category,
      contract_type: changes.contractType,
      project_types: changes.projectTypes,
      dev_modes: changes.devModes,
      amount: changes.amount,
      deposit_date: changes.depositDate,
      start_date: changes.startDate,
      expected_end_date: changes.expectedEndDate,
      actual_end_date: changes.actualEndDate,
      notes: changes.notes,
      status: changes.status,
    });

    return success(contract);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('contracts:put:id', error);
    return failure(500, 'Unexpected error');
  }
}

export async function DELETE(request: NextRequest, context: { params: unknown }) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireAdmin(profile);

    const params = parseParams(context.params);

    await deleteContract(supabase, params.contractId);

    return success({ success: true });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('contracts:delete:id', error);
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

