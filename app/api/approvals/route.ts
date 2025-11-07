import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import type { ApprovalRequest, AppRole, AuthStatus, SignupMatchType } from '@/lib/types';
import type { Database } from '@/lib/supabase/database.types';
import type { User } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { profile } = await getAuthContext({ request });
    requireAdmin(profile);

    const adminClient = getSupabaseAdminClient();

    // Get all pending approvals with user and candidate people data
    let { data: approvals, error } = await adminClient
      .from('approvals')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    const approvalRows = approvals ?? [];
    const approvalUserIds = new Set(approvalRows.map((approval) => approval.user_id));

    const missingPendingUsers = await findUsersMissingApprovals(adminClient, approvalUserIds);

    if (missingPendingUsers.length > 0) {
      const insertPayload = missingPendingUsers.map((user) => ({
        user_id: user.id,
        match_type: 'no_match' as Database['public']['Enums']['match_type'],
        candidate_people_ids: [],
        linked_person_id: null,
        status: 'pending' as Database['public']['Enums']['approval_status'],
      }));

      const { data: inserted, error: insertError } = await adminClient
        .from('approvals')
        .insert(insertPayload)
        .select('*');

      if (insertError) {
        console.error('approvals:sync insert error', insertError);
      } else if (inserted) {
        approvals = [...approvalRows, ...inserted];
      }
    }

    approvals = approvals ?? approvalRows;

    // Enrich with user data
    type ApprovalRow = Database['public']['Tables']['approvals']['Row'];
    type PersonRow = Database['public']['Tables']['people']['Row'];

    const mapRole = (value: unknown): AppRole => {
      if (value === 'admin' || value === 'manager' || value === 'member') {
        return value;
      }
      return 'member';
    };

    const mapStatus = (value: unknown): AuthStatus | null => {
      if (value === 'active' || value === 'pending_approval' || value === 'needs_review' || value === 'rejected') {
        return value;
      }
      return null;
    };

    const mapApproval = async (approval: ApprovalRow): Promise<ApprovalRequest> => {
      let userSummary: ApprovalRequest['user'] | null = null;
      if (approval.user_id) {
        const {
          data: userData,
          error: userError,
        } = await adminClient.auth.admin.getUserById(approval.user_id);

        if (userError && userError.status !== 404) {
          console.error('approvals:get user lookup', {
            approvalId: approval.id,
            userId: approval.user_id,
            error: userError.message,
          });
        } else if (userData?.user) {
          const metadata = (userData.user.user_metadata ?? {}) as Record<string, unknown>;

          userSummary = {
            id: userData.user.id,
            email: userData.user.email,
            fullName: (metadata.full_name as string) ?? null,
            phone: (metadata.phone as string) ?? null,
            role: mapRole(metadata.role),
            status: mapStatus(metadata.status),
          };
        }
      }

      let candidatePeople: ApprovalRequest['candidatePeople'] = [];
      if (approval.candidate_people_ids && approval.candidate_people_ids.length > 0) {
        const { data: peopleData } = await adminClient
          .from('people')
          .select('id,name,role,email,secondary_email,phone')
          .in('id', approval.candidate_people_ids);

        candidatePeople = (peopleData ?? []).map((person: PersonRow) => ({
          id: person.id,
          name: person.name ?? null,
          role: person.role,
          email: person.email,
          secondaryEmail: person.secondary_email,
          phone: person.phone,
        }));
      }

      return {
        id: approval.id,
        status: approval.status as ApprovalRequest['status'],
        matchType: (approval.match_type ?? 'no_match') as SignupMatchType,
        createdAt: approval.created_at,
        reviewedAt: approval.reviewed_at,
        reviewedBy: approval.reviewed_by,
        rejectionReason: approval.rejection_reason,
        linkedPersonId: approval.linked_person_id,
        user:
          userSummary ?? {
            id: approval.user_id,
            email: null,
            fullName: null,
            phone: null,
            role: 'member',
            status: 'pending_approval',
          },
        candidatePeople,
        matchSummary: {
          candidateCount: approval.candidate_people_ids?.length ?? 0,
        },
      };
    };

    const enrichedApprovals = await Promise.all(
      (approvals || approvalRows).map(async (approval) => {
        return mapApproval(approval as ApprovalRow);
      })
    );

    return success(enrichedApprovals satisfies ApprovalRequest[]);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('approvals:get', error);
    return failure(500, 'Unexpected error');
  }
}

const PENDING_STATUS = 'pending_approval';

const findUsersMissingApprovals = async (
  adminClient: ReturnType<typeof getSupabaseAdminClient>,
  approvalUserIds: Set<string>
): Promise<User[]> => {
  const pendingUsers: User[] = [];
  const perPage = 100;
  let page = 1;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });

    if (error) {
      throw new ApiError(500, 'Failed to load pending users', error.message);
    }

    const users = data?.users ?? [];

    pendingUsers.push(
      ...users.filter((user) => {
        const status = (user.user_metadata?.status as string | undefined) ?? null;
        return status === PENDING_STATUS;
      })
    );

    if (!users.length || users.length < perPage) {
      break;
    }

    page += 1;
  }

  return pendingUsers.filter((user) => !approvalUserIds.has(user.id));
};
