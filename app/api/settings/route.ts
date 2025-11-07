import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { getSettings, updateSettings } from '@/lib/services/settings';
import { settingsUpdateSchema } from '@/lib/validation/settings';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { supabase } = await getAuthContext({ request });

    const settings = await getSettings(supabase);

    return success(settings);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('settings:get', error);
    return failure(500, 'Unexpected error');
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { supabase, profile } = await getAuthContext({ request });
    requireAdmin(profile);

    const payload = await request.json();
    const parsed = settingsUpdateSchema.safeParse(payload);

    if (!parsed.success) {
      throw new ApiError(400, 'Invalid payload', parsed.error.flatten());
    }

    const updated = await updateSettings(supabase, {
      project_types: parsed.data.projectTypes,
      dev_modes: parsed.data.devModes,
      tags: parsed.data.tags,
      work_hours_per_day: parsed.data.workHoursPerDay,
      work_days_this_month: parsed.data.workDaysThisMonth,
    });

    return success(updated);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('settings:put', error);
    return failure(500, 'Unexpected error');
  }
}
