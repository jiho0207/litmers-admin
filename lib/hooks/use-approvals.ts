import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { approvalsApi } from '@/lib/api-client/approvals';
import { useToast } from '@/hooks/use-toast';
import type { ApproveUserInput, RejectUserInput } from '@/lib/validation/auth';

export function useApprovals() {
  return useQuery({
    queryKey: ['approvals'],
    queryFn: () => approvalsApi.list(),
    staleTime: 30 * 1000, // 30 seconds
  });
}

export function useApproveSignup() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ approvalId, input }: { approvalId: string; input: ApproveUserInput }) =>
      approvalsApi.approve(approvalId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] });
      toast({
        title: '승인 완료',
        description: '회원가입이 승인되었습니다.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: '승인 실패',
        description: error.message || '승인 처리 중 오류가 발생했습니다.',
        variant: 'destructive',
      });
    },
  });
}

export function useRejectSignup() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ approvalId, input }: { approvalId: string; input: RejectUserInput }) =>
      approvalsApi.reject(approvalId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] });
      toast({
        title: '거절 완료',
        description: '회원가입이 거절되었습니다.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: '거절 실패',
        description: error.message || '거절 처리 중 오류가 발생했습니다.',
        variant: 'destructive',
      });
    },
  });
}
