import { apiClient } from './base';
import type { ApprovalRequest } from '@/lib/types';
import type { ApproveUserInput, RejectUserInput } from '@/lib/validation/auth';

export const approvalsApi = {
  list: async (): Promise<ApprovalRequest[]> => {
    return apiClient.get<ApprovalRequest[]>('/api/approvals');
  },

  approve: async (approvalId: string, input: ApproveUserInput): Promise<void> => {
    return apiClient.post<void>(`/api/approvals/${approvalId}/approve`, input);
  },

  reject: async (approvalId: string, input: RejectUserInput): Promise<void> => {
    return apiClient.post<void>(`/api/approvals/${approvalId}/reject`, input);
  },
};
