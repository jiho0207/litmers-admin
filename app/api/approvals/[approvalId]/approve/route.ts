import { NextRequest } from 'next/server';

import { getAuthContext, requireAdmin } from '@/lib/api/auth';
import { ApiError, isApiError } from '@/lib/api/errors';
import { failure, success } from '@/lib/api/responses';
import { getSupabaseAdminClient } from '@/lib/supabase/server';
import { approvalIdParamSchema, approveUserSchema } from '@/lib/validation/auth';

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
    const bodyParsed = approveUserSchema.safeParse(body);
    if (!bodyParsed.success) {
      throw new ApiError(400, 'Invalid payload', bodyParsed.error.flatten());
    }

    const { approvalId } = paramsParsed.data;
    const { linkedPersonId, createNewPerson, newPersonData } = bodyParsed.data;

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

    const {
      data: userResult,
      error: userLookupError,
    } = await adminClient.auth.admin.getUserById(approval.user_id);

    if (userLookupError || !userResult?.user) {
      throw new ApiError(500, 'Failed to load user for approval', userLookupError?.message);
    }

    let finalPersonId = linkedPersonId;

    // Create new person if requested
    if (createNewPerson && newPersonData) {
      const { data: newPerson, error: personError } = await adminClient
        .from('people')
        .insert({
          name: newPersonData.name,
          role: newPersonData.role,
          contract_type: newPersonData.contractType,
          annual_salary: newPersonData.annualSalary,
          skill_stacks: newPersonData.skillStacks || [],
          email: userResult.user.email,
          phone: userResult.user.user_metadata?.phone,
          active: true,
        })
        .select()
        .single();

      if (personError) {
        throw new ApiError(500, 'Failed to create person', personError.message);
      }

      finalPersonId = newPerson.id;
    }

    // Update approval record
    const { error: updateApprovalError } = await adminClient
      .from('approvals')
      .update({
        status: 'active',
        linked_person_id: finalPersonId,
        reviewed_by: profile.email || profile.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', approvalId);

    if (updateApprovalError) {
      throw new ApiError(500, 'Failed to update approval', updateApprovalError.message);
    }

    // Update user status and link person
    const updatedMetadata = {
      ...(userResult.user.user_metadata ?? {}),
      status: 'active',
      person_id: finalPersonId,
    } as Record<string, unknown>;

    const { error: userUpdateError } = await adminClient.auth.admin.updateUserById(approval.user_id, {
      user_metadata: updatedMetadata,
    });

    if (userUpdateError) {
      throw new ApiError(500, 'Failed to update user', userUpdateError.message);
    }

    return success({
      message: 'User approved successfully',
      approval: {
        id: approvalId,
        userId: approval.user_id,
        linkedPersonId: finalPersonId,
      },
    });
  } catch (error) {
    if (isApiError(error)) {
      return failure(error.status, error.message, error.payload);
    }

    console.error('approvals:approve', error);
    return failure(500, 'Unexpected error');
  }
}
