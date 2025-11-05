import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authApi, type LoginInput, type SignupInput } from '@/lib/api-client/auth';
import { useAuthStore } from '@/lib/stores/auth-store';
import { useToast } from '@/hooks/use-toast';

export function useLogin() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { toast } = useToast();

  return useMutation({
    mutationKey: ['login'],
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: (data) => {
      setAuth(data.user, data.session.access_token);
      toast({
        title: '로그인 성공',
        description: `환영합니다, ${data.user.user_metadata.full_name}님!`,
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
    mutationKey: ['signup'],
    mutationFn: (input: SignupInput) => authApi.signup(input),
    onSuccess: () => {
      toast({
        title: '회원가입 신청 완료',
        description: '관리자 승인 후 로그인 가능합니다.',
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
    mutationKey: ['logout'],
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
  const setAuth = useAuthStore((state) => state.setAuth);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const query = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => authApi.getCurrentUser(),
    enabled: !!token && !user,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: false,
  });

  // Handle success and error with useEffect
  if (query.isSuccess && query.data && token && !user) {
    setAuth(query.data, token);
  }

  if (query.isError) {
    clearAuth();
  }

  return query;
}

export function useAuth() {
  const store = useAuthStore();
  
  return {
    user: store.user,
    token: store.token,
    isAuthenticated: store.isAuthenticated,
    isAdmin: store.user?.user_metadata.role === 'admin',
    isManager: store.user?.user_metadata.role === 'manager' || store.user?.user_metadata.role === 'admin',
  };
}

