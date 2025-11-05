import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { approvalIdParamSchema, rejectUserSchema } from '@/lib/validation/auth';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  { params }: { params: { approvalId: string } }
) {
  try {
    const { profile } = await getAuthContext({ request });
    requireAdmin(profile);

    const paramsParsed = approvalIdParamSchema.safeParse(params);
    if (!paramsParsed.success) {
      throw new ApiError(400, 'Invalid approval ID', paramsParsed.error.flatten());
    }

    const body = await request.json();
    const bodyParsed = rejectUserSchema.safeParse(body);
    if (!bodyParsed.success) {
      throw new ApiError(400, 'Invalid payload', bodyParsed.error.flatten());
    }

    const { approvalId } = paramsParsed.data;
    const { reason } = bodyParsed.data;

    const adminClient = getSupabaseAdminClient();

    // Get approval record
    const { data: approval, error: approvalError } = await adminClient
      .from('approvals')
      .select('*')
      .eq('id', approvalId)
      .single();

    if (approvalError || !approval) {
      throw new ApiError(404, 'Approval not found');
    }

    if (approval.status !== 'pending') {
      throw new ApiError(400, 'Approval already processed');
    }

    // Update approval record
    const { error: updateApprovalError } = await adminClient
      .from('approvals')
      .update({
        status: 'rejected',
        rejection_reason: reason,
        reviewed_by: profile.email || profile.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', approvalId);

    if (updateApprovalError) {
      throw new ApiError(500, 'Failed to update approval', updateApprovalError.message);
    }

    // Update user status
    const { error: userUpdateError } = await adminClient.auth.admin.updateUserById(
      approval.user_id,
      {
        user_metadata: {
          status: 'rejected',
        },
      }
    );

    if (userUpdateError) {
      throw new ApiError(500, 'Failed to update user', userUpdateError.message);
    }

    // Optionally: Ban the user to prevent login attempts
    await adminClient.auth.admin.updateUserById(approval.user_id, {
      ban_duration: '876000h', // 100 years
    });

    return success({
      message: 'User rejected successfully',
      approval: {
        id: approvalId,
        userId: approval.user_id,
        reason,
      },
    });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('approvals:reject', error);
    return failure(500, 'Unexpected error');
  }
}

