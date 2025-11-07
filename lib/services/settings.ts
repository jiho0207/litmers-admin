import type { SupabaseClient } from '@supabase/supabase-js';

import { ApiError } from '@/lib/api/errors';
import type { Database } from '@/lib/supabase/database.types';

type DbClient = SupabaseClient<Database>;

export type SettingsRow = Database['public']['Tables']['settings']['Row'];
export type SettingsUpdate = Database['public']['Tables']['settings']['Update'];

const ensureSettingsRow = async (client: DbClient) => {
  const { data, error } = await client
    .from('settings')
    .select('*')
    .order('created_at', { ascending: true })
    .limit(1);

  if (error) {
    throw new ApiError(500, 'Failed to load settings', error.message);
  }

  if (data && data.length > 0) {
    return data[0];
  }

  const { data: inserted, error: insertError } = await client
    .from('settings')
    .insert({
      project_types: [],
      dev_modes: [],
      tags: [],
      work_hours_per_day: 8,
      work_days_this_month: [],
    })
    .select('*')
    .single();

  if (insertError) {
    throw new ApiError(500, 'Failed to initialize settings', insertError.message);
  }

  return inserted;
};

export const getSettings = async (client: DbClient) => {
  return ensureSettingsRow(client);
};

export const updateSettings = async (client: DbClient, payload: Partial<SettingsUpdate>) => {
  const current = await ensureSettingsRow(client);

  const { data, error } = await client
    .from('settings')
    .update({
      project_types: payload.project_types ?? current.project_types,
      dev_modes: payload.dev_modes ?? current.dev_modes,
      tags: payload.tags ?? current.tags,
      work_hours_per_day: payload.work_hours_per_day ?? current.work_hours_per_day,
      work_days_this_month: payload.work_days_this_month ?? current.work_days_this_month,
    })
    .eq('id', current.id)
    .select('*')
    .single();

  if (error) {
    throw new ApiError(500, 'Failed to update settings', error.message);
  }

  return data;
};
