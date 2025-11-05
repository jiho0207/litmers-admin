import { apiClient } from './base';

export interface LoginInput {
  email: string;
  password: string;
}

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  role: string;
  skillStacks?: string[];
}

export interface AuthUser {
  id: string;
  email: string;
  user_metadata: {
    full_name: string;
    role: string;
    status: string;
    person_id?: string;
  };
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: AuthUser;
}

export interface AuthResponse {
  user: AuthUser;
  session: AuthSession;
}

export const authApi = {
  login: async (input: LoginInput): Promise<AuthResponse> => {
    return apiClient.post<AuthResponse>('/api/auth/login', input);
  },

  signup: async (input: SignupInput): Promise<AuthResponse> => {
    return apiClient.post<AuthResponse>('/api/auth/signup', input);
  },

  logout: async (): Promise<void> => {
    return apiClient.post<void>('/api/auth/logout');
  },

  getCurrentUser: async (): Promise<AuthUser> => {
    return apiClient.get<AuthUser>('/api/auth/profile');
  },
};

