import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import { handleAuthorizationError, requirePeopleManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

type RejectPayload = {
  approvalId: string
  reason?: string
}

/**
 * @swagger
 * /api/approvals/reject:
 *   post:
 *     summary: Reject a pending user registration and delete user account
 *     description: Rejects a pending approval request, deletes the user account from auth.users, and removes the approval record. Requires accessPeopleManagement permission.
 *     tags:
 *       - Approvals
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RejectPayload'
 *     responses:
 *       200:
 *         description: Rejection successful, user account deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *       400:
 *         description: Invalid payload or approval already processed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - missing or invalid authentication
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - missing required permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Approval not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export async function POST(request: NextRequest) {
  try {
    const { session } = await requirePeopleManagementAccess()
    const payload = (await request.json()) as RejectPayload

    if (!payload?.approvalId) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
    }

    const service = await getServiceSupabaseClient()
    const { data: approval, error: approvalError } = await service
      .from("approvals")
      .select("*")
      .eq("id", payload.approvalId)
      .single()

    if (approvalError || !approval) {
      return NextResponse.json({ error: approvalError?.message ?? "Approval not found" }, { status: 404 })
    }

    if (approval.status !== "pending") {
      return NextResponse.json({ error: "Approval already processed" }, { status: 400 })
    }

    const { error: deleteUserError } = await service.auth.admin.deleteUser(approval.user_id)

    if (deleteUserError) {
      return NextResponse.json({ error: deleteUserError.message }, { status: 400 })
    }

    const { error: deleteApprovalError } = await service.from("approvals").delete().eq("id", payload.approvalId)

    if (deleteApprovalError) {
      return NextResponse.json({ error: deleteApprovalError.message }, { status: 400 })
    }

    const now = new Date().toISOString()
    await service.from("audit_logs").insert({
      id: crypto.randomUUID(),
      entity_type: "Approval",
      entity_id: payload.approvalId,
      action: "DELETE",
      actor: session.user.id,
      at: now,
      diff: [],
      message: payload.reason ? `Approval rejected: ${payload.reason}` : "Approval rejected",
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("Approval rejection API error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
