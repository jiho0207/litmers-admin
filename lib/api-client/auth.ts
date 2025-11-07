import { apiClient } from './base';
import type { LoginInput, SignupInput } from '@/lib/validation/auth';
import type { CurrentUserResponse, LoginResponse, SignupResponse } from '@/lib/types';

export const authApi = {
  login: async (input: LoginInput): Promise<LoginResponse> => {
    return apiClient.post<LoginResponse>('/api/auth/login', input);
  },

  signup: async (input: SignupInput): Promise<SignupResponse> => {
    return apiClient.post<SignupResponse>('/api/auth/signup', input);
  },

  logout: async (): Promise<void> => {
    return apiClient.post<void>('/api/auth/logout');
  },

  getCurrentUser: async (): Promise<CurrentUserResponse> => {
    return apiClient.get<CurrentUserResponse>('/api/auth/profile');
  },
};

export type { LoginInput, SignupInput } from '@/lib/validation/auth';
