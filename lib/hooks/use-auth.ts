import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authApi, type LoginInput, type SignupInput } from '@/lib/api-client/auth';
import { useAuthStore } from '@/lib/stores/auth-store';
import { useToast } from '@/hooks/use-toast';
import type { AppProfile, AuthUser } from '@/lib/types';

const normalizeAuthUser = (user: Partial<AuthUser> & { id: string }): AuthUser => ({
  id: user.id,
  email: user.email ?? null,
  fullName: user.fullName ?? user.email ?? null,
  role: user.role ?? 'member',
  personId: user.personId ?? null,
  status: user.status,
});

export function useLogin() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { toast } = useToast();

  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: (data) => {
      const authUser = normalizeAuthUser({ ...data.user });
      setAuth({ user: authUser, token: data.session.access_token });

      const displayName = authUser.fullName ?? authUser.email ?? '사용자';
      toast({
        title: '로그인 성공',
        description: `환영합니다, ${displayName}님!`,
      });
      router.push('/dashboard');
    },
    onError: (error: Error) => {
      toast({
        title: '로그인 실패',
        description: error.message || '이메일 또는 비밀번호가 올바르지 않습니다.',
        variant: 'destructive',
      });
    },
  });
}

export function useSignup() {
  const router = useRouter();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (input: SignupInput) => authApi.signup(input),
    onSuccess: (data) => {
      toast({
        title: '회원가입 신청 완료',
        description: data.message,
      });
      router.push('/login');
    },
    onError: (error: Error) => {
      toast({
        title: '회원가입 실패',
        description: error.message || '회원가입 중 오류가 발생했습니다.',
        variant: 'destructive',
      });
    },
  });
}

export function useLogout() {
  const router = useRouter();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      clearAuth();
      queryClient.clear();
      toast({
        title: '로그아웃 완료',
        description: '안전하게 로그아웃되었습니다.',
      });
      router.push('/login');
    },
    onError: () => {
      // Even if the API call fails, clear local auth
      clearAuth();
      queryClient.clear();
      router.push('/login');
    },
  });
}

export function useCurrentUser() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const setAuth = useAuthStore((state) => state.setAuth);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const query = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => authApi.getCurrentUser(),
    enabled: !!token,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  });

  const { data, isSuccess, isError } = query;

  useEffect(() => {
    if (!isSuccess || !data || !token) {
      return;
    }

    const profileData: AppProfile = data.profile;
    const normalizedUser = normalizeAuthUser({
      id: profileData.id ?? data.user.id,
      email: profileData.email ?? data.user.email,
      fullName: profileData.fullName ?? data.user.email,
      role: profileData.role,
      personId: profileData.personId,
    });

    const shouldUpdate =
      !user ||
      !profile ||
      profile.id !== profileData.id ||
      profile.role !== profileData.role;

    if (shouldUpdate) {
      setAuth({
        user: normalizedUser,
        token,
        profile: profileData,
      });
    }
  }, [isSuccess, data, token, setAuth, user, profile]);

  useEffect(() => {
    if (isError) {
      clearAuth();
    }
  }, [isError, clearAuth]);

  return query;
}

export function useAuth() {
  const store = useAuthStore();

  const role = store.profile?.role ?? store.user?.role ?? 'member';

  return {
    user: store.user,
    profile: store.profile,
    token: store.token,
    isAuthenticated: store.isAuthenticated,
    isAdmin: role === 'admin',
    isManager: role === 'admin' || role === 'manager',
  };
}
