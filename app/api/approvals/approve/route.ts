import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import type { ContractType, PersonRole } from "@/lib/types"
import { handleAuthorizationError, requirePeopleManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

type ApprovalPayload = {
  approvalId: string
  person: {
    name: string
    role: PersonRole
    contractType: ContractType
    annualSalary?: number | null
    skillStacks: string[]
    active: boolean
    permissions: {
      viewAllPersonalWork: boolean
      accessProjectManagement: boolean
      viewProjectCosts: boolean
      accessCompanyManagement: boolean
      accessPeopleManagement: boolean
      accessAdminDashboard: boolean
      accessSettings: boolean
    }
    notes?: string | null
  }
}

/**
 * @swagger
 * /api/approvals/approve:
 *   post:
 *     summary: Approve a pending user registration and create person record
 *     description: Approves a pending approval request and creates a new person record with permissions. Requires accessPeopleManagement permission.
 *     tags:
 *       - Approvals
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ApprovalPayload'
 *     responses:
 *       200:
 *         description: Approval successful, person created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApprovalResponse'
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
    const payload = (await request.json()) as ApprovalPayload

    if (!payload?.approvalId || !payload.person?.name) {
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

    // Type assertion for approval data
    const approvalData = approval as {
      id: string
      user_id: string
      status: "pending" | "approved" | "rejected"
      [key: string]: unknown
    }

    if (approvalData.status !== "pending") {
      return NextResponse.json({ error: "Approval already processed" }, { status: 400 })
    }

    // Get user email from auth.users
    const { data: userData, error: userError } = await service.auth.admin.getUserById(approvalData.user_id)

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: userError?.message ?? "User linked to approval not found" },
        { status: 404 },
      )
    }

    const userEmail = userData.user.email
    if (!userEmail) {
      return NextResponse.json({ error: "User email not found" }, { status: 400 })
    }

    const personId = crypto.randomUUID()
    const now = new Date().toISOString()

    const { error: personError } = await service.from("people").insert({
      id: personId,
      name: payload.person.name,
      role: payload.person.role,
      contract_type: payload.person.contractType,
      annual_salary: payload.person.annualSalary ?? null,
      skill_stacks: payload.person.skillStacks ?? [],
      active: payload.person.active,
      email: userEmail,
      created_at: now,
      updated_at: now,
    })

    if (personError) {
      return NextResponse.json({ error: personError.message }, { status: 400 })
    }

    // Map permission field names to actual database column names
    const { error: permissionError } = await service.from("person_permissions").insert({
      person_id: personId,
      personal_work_access: payload.person.permissions.viewAllPersonalWork,
      project_menu_access: payload.person.permissions.accessProjectManagement,
      project_cost_access: payload.person.permissions.viewProjectCosts,
      client_menu_access: payload.person.permissions.accessCompanyManagement,
      workforce_menu_access: payload.person.permissions.accessPeopleManagement,
      manager_dashboard_access: payload.person.permissions.accessAdminDashboard,
      settings_menu_access: payload.person.permissions.accessSettings,
      created_at: now,
      updated_at: now,
    })

    if (permissionError) {
      return NextResponse.json({ error: permissionError.message }, { status: 400 })
    }

    const { error: approvalUpdateError } = await service
      .from("approvals")
      .update({
        status: "approved",
        linked_person_id: personId,
        reviewed_by: session.user.id,
        reviewed_at: now,
      })
      .eq("id", payload.approvalId)

    if (approvalUpdateError) {
      return NextResponse.json({ error: approvalUpdateError.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, personId })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled
    console.error("Approval approve API error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
