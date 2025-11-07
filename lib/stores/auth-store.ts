import { create } from 'zustand';
import type { AppProfile, AuthUser } from '@/lib/types';

type SetAuthPayload = {
  user: AuthUser;
  token: string;
  profile?: AppProfile | null;
};

interface AuthState {
  user: AuthUser | null;
  profile: AppProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (payload: SetAuthPayload) => void;
  clearAuth: () => void;
  init: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  token: null,
  isAuthenticated: false,

  setAuth: ({ user, token, profile }) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
    set({
      user,
      token,
      profile: profile ?? null,
      isAuthenticated: true,
    });
  },

  clearAuth: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
    set({ user: null, profile: null, token: null, isAuthenticated: false });
  },

  init: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      if (token) {
        set({ token, isAuthenticated: true });
      }
    }
  },
}));
