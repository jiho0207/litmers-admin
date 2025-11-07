import { apiClient } from './base';
import type { Settings } from '@/lib/types';
import type { SettingsUpdateInput } from '@/lib/validation/settings';

type SettingsResponse = {
  id: string;
  project_types: string[];
  dev_modes: string[];
  tags: string[] | null;
  work_hours_per_day: number | null;
  work_days_this_month: string[] | null;
  created_at: string;
  updated_at: string;
};

const mapToDomain = (payload: SettingsResponse): Settings => ({
  projectTypes: payload.project_types ?? [],
  devModes: payload.dev_modes ?? [],
  tags: payload.tags ?? [],
  workHoursPerDay: payload.work_hours_per_day ?? 8,
  workDaysThisMonth: payload.work_days_this_month ?? [],
});

export const settingsApi = {
  get: async (): Promise<Settings> => {
    const response = await apiClient.get<SettingsResponse>('/api/settings');
    return mapToDomain(response);
  },
  update: async (input: Partial<SettingsUpdateInput>): Promise<Settings> => {
    const response = await apiClient.put<SettingsResponse>('/api/settings', input);
    return mapToDomain(response);
  },
};
