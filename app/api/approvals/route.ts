import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin } from '@/lib/api/auth';
import { isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { getSupabaseAdminClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { profile } = await getAuthContext({ request });
    requireAdmin(profile);

    const adminClient = getSupabaseAdminClient();

    // Get all pending approvals with user and candidate people data
    const { data: approvals, error } = await adminClient
      .from('approvals')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    // Enrich with user data
    const enrichedApprovals = await Promise.all(
      (approvals || []).map(async (approval) => {
        // Get user data
        const { data: userData } = await adminClient.auth.admin.getUserById(approval.user_id);

        // Get candidate people data
        let candidatePeople = [];
        if (approval.candidate_people_ids && approval.candidate_people_ids.length > 0) {
          const { data: peopleData } = await adminClient
            .from('people')
            .select('*')
            .in('id', approval.candidate_people_ids);
          candidatePeople = peopleData || [];
        }

        return {
          ...approval,
          user: userData
            ? {
                id: userData.user.id,
                email: userData.user.email,
                fullName: userData.user.user_metadata?.full_name,
                phone: userData.user.user_metadata?.phone,
              }
            : null,
          candidatePeople,
        };
      })
    );

    // Transform to match client expectations
    const transformedApprovals = enrichedApprovals.map((approval) => ({
      id: approval.id,
      user_id: approval.user_id,
      email: approval.email,
      full_name: approval.full_name,
      role: approval.role,
      skill_stacks: approval.skill_stacks || [],
      status: approval.status,
      created_at: approval.created_at,
      reviewed_at: approval.reviewed_at,
      reviewed_by: approval.reviewed_by,
      rejection_reason: approval.rejection_reason,
    }));

    return success(transformedApprovals);
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('approvals:get', error);
    return failure(500, 'Unexpected error');
  }
}

