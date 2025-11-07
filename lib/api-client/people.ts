import { apiClient } from './base';
import type { PersonCreateInput, PersonPermissionsInput } from '@/lib/validation/people';
import type { PersonWithPermissions } from '@/lib/services/people';

export type CreatePersonInput = PersonCreateInput;

export type PeopleListResponse = {
  data: PersonWithPermissions[];
};

export const peopleApi = {
  list: async (params?: { role?: string; active?: boolean; search?: string }): Promise<PeopleListResponse> => {
    const searchParams = new URLSearchParams();
    if (params?.role) searchParams.set('role', params.role);
    if (params?.active !== undefined) searchParams.set('active', String(params.active));
    if (params?.search) searchParams.set('search', params.search);
    
    const query = searchParams.toString();
    return apiClient.get<PeopleListResponse>(`/api/people${query ? `?${query}` : ''}`);
  },

  create: async (input: CreatePersonInput): Promise<PersonWithPermissions> => {
    return apiClient.post<PersonWithPermissions>('/api/people', input);
  },

  createPermissions: async (personId: string, input: PersonPermissionsInput): Promise<void> => {
    return apiClient.post<void>(`/api/people/${personId}/permissions`, input);
  },
};
