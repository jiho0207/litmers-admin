import { apiClient } from './base';

export interface Approval {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  skill_stacks: string[];
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
  rejection_reason?: string;
}

export interface ApproveInput {
  linkedPersonId?: string;
  createNewPerson?: {
    contractType: string;
    annualSalary?: number;
  };
}

export interface RejectInput {
  reason: string;
}

export const approvalsApi = {
  list: async (): Promise<Approval[]> => {
    return apiClient.get<Approval[]>('/api/approvals');
  },

  approve: async (approvalId: string, input: ApproveInput): Promise<void> => {
    return apiClient.post<void>(`/api/approvals/${approvalId}/approve`, input);
  },

  reject: async (approvalId: string, input: RejectInput): Promise<void> => {
    return apiClient.post<void>(`/api/approvals/${approvalId}/reject`, input);
  },
};

