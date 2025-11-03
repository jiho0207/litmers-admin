import { NextRequest } from 'next/server';

import { getAuthContext, requireManagerOrAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { createContract, listContracts } from '@/lib/services/contracts';
import {
  contractCreateSchema,
  contractListQuerySchema,
} from '@/lib/validation/contracts';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const parsed = contractListQuerySchema.safeParse(
      Object.fromEntries(request.nextUrl.searchParams)
    );

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid query parameters', parsed.error.flatten());
    }

    const { data, total } = await listContracts(supabase, {
      companyId: parsed.data.companyId,
      status: parsed.data.status,
      salesOwnerId: parsed.data.salesOwnerId,
      pmOwnerId: parsed.data.pmOwnerId,
      startDateFrom: parsed.data.startDateFrom,
      endDateTo: parsed.data.endDateTo,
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

    console.error('contracts:get', error);
    return failure(500, 'Unexpected error');
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireManagerOrAdmin(profile);

    const body = await request.json();
    const parsed = contractCreateSchema.safeParse(body);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const contract = await createContract(supabase, {
      company_id: parsed.data.companyId,
      sales_owner_id: parsed.data.salesOwnerId,
      pm_owner_id: parsed.data.pmOwnerId ?? null,
      project_name: parsed.data.projectName,
      category: parsed.data.category ?? null,
      contract_type: parsed.data.contractType,
      project_types: parsed.data.projectTypes ?? [],
      dev_modes: parsed.data.devModes ?? [],
      amount: parsed.data.amount,
      deposit_date: parsed.data.depositDate ?? null,
      start_date: parsed.data.startDate ?? null,
      expected_end_date: parsed.data.expectedEndDate ?? null,
      actual_end_date: parsed.data.actualEndDate ?? null,
      notes: parsed.data.notes ?? null,
      status: parsed.data.status ?? null,
    });

    return success(contract, { status: 201 });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('contracts:post', error);
    return failure(500, 'Unexpected error');
  }
}

