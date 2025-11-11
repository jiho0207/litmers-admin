import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import { handleAuthorizationError, requirePeopleManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

/**
 * @swagger
 * /api/approvals/{id}/user:
 *   get:
 *     summary: Get user information for an approval request
 *     description: Retrieves user information (email, metadata) associated with an approval request. Requires accessPeopleManagement permission.
 *     tags:
 *       - Approvals
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Approval request ID
 *     responses:
 *       200:
 *         description: User information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 approval:
 *                   type: object
 *                   description: Approval record
 *                 user:
 *                   $ref: '#/components/schemas/UserInfo'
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
 *         description: Approval or user not found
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
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requirePeopleManagementAccess()

    const { id } = await params

    if (!id) {
      return NextResponse.json({ error: "Approval ID is required" }, { status: 400 })
    }

    const service = await getServiceSupabaseClient()
    const { data: approval, error: approvalError } = await service
      .from("approvals")
      .select("*")
      .eq("id", id)
      .single()

    if (approvalError || !approval) {
      return NextResponse.json({ error: approvalError?.message ?? "Approval not found" }, { status: 404 })
    }

    const { data: userData, error: userError } = await service.auth.admin.getUserById(approval.user_id)

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: userError?.message ?? "User linked to approval not found" },
        { status: 404 },
      )
    }

    return NextResponse.json({
      approval,
      user: {
        email: userData.user.email,
        metadata: userData.user.user_metadata,
      },
    })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("Failed to fetch approval user info:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
