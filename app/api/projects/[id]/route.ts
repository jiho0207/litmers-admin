import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireProjectManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

const updateProjectSchema = z.object({
  projectName: z.string().min(1, "프로젝트명은 필수입니다.").optional(),
  companyId: z.string().uuid("유효하지 않은 회사 ID입니다.").optional(),
  pmOwnerId: z.preprocess(
    (val) => (val === "" || val === undefined ? null : val),
    z.string().uuid().nullable().optional()
  ),
  notes: z.string().nullable().optional(),
  status: z.enum(["계획", "진행", "완료", "보류", "취소"]).optional(),
})

/**
 * @swagger
 * /api/projects/{id}:
 *   get:
 *     summary: Get a single project by ID
 *     description: Retrieves detailed information for a specific project. Requires project management access.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The project ID
 *     responses:
 *       200:
 *         description: Project retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - missing required permissions
 *       404:
 *         description: Project not found
 *       500:
 *         description: Internal server error
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireProjectManagementAccess()

    const { id } = await params
    console.log("📩 [GET /api/projects/[id]] received id:", id)

    const service = await getServiceSupabaseClient()

    const { data, error } = await service
      .from("projects")
      .select("*")
      .eq("id", id)
      .single()

    console.log("📤 [GET /api/projects/[id]] supabase result:", { data, error })

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "프로젝트를 찾을 수 없습니다." }, { status: 404 })
      }
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Map database fields to API response format
    const responseData = {
      id: data.id,
      projectName: data.name, // Map name from DB → projectName for UI
      name: data.name, // Keep for backward compatibility
      companyId: data.company_id,
      pmOwnerId: data.pm_owner_id,
      notes: data.notes,
      status: data.status,
      contractIds: data.contract_ids || [],
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }

    return NextResponse.json(responseData)
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    console.error("[projects/[id] GET] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

/**
 * @swagger
 * /api/projects/{id}:
 *   put:
 *     summary: Update a project
 *     description: Updates an existing project's information. Requires project management access.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The project ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               projectName:
 *                 type: string
 *                 description: The name of the project
 *               companyId:
 *                 type: string
 *                 format: uuid
 *                 description: The ID of the company this project belongs to
 *               pmOwnerId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *                 description: The ID of the PM assigned to this project
 *               notes:
 *                 type: string
 *                 nullable: true
 *                 description: Additional notes for the project
 *               status:
 *                 type: string
 *                 enum: [계획, 진행, 완료, 보류, 취소]
 *                 description: Project status
 *     responses:
 *       200:
 *         description: Project updated successfully
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - missing required permissions
 *       404:
 *         description: Project not found
 *       500:
 *         description: Internal server error
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireProjectManagementAccess()

    const { id } = await params
    const body = await request.json()
    console.log("📩 [PUT /api/projects/[id]] received:", { id, body })

    const validated = updateProjectSchema.parse(body)

    const service = await getServiceSupabaseClient()

    // Build update payload with only provided fields (map projectName → name for DB)
    // Filter out undefined values to prevent overwriting existing data with null
    const updatePayload: Record<string, any> = {}

    if (validated.projectName !== undefined) {
      updatePayload.name = validated.projectName // Map projectName → name for DB
    }
    if (validated.companyId !== undefined) {
      updatePayload.company_id = validated.companyId
    }
    if (validated.pmOwnerId !== undefined) {
      updatePayload.pm_owner_id = validated.pmOwnerId
    }
    if (validated.notes !== undefined) {
      updatePayload.notes = validated.notes
    }
    if (validated.status !== undefined) {
      updatePayload.status = validated.status
    }

    // Always update updated_at timestamp
    updatePayload.updated_at = new Date().toISOString()

    console.log("📌 Final payload (filtered undefined):", updatePayload)

    const { data, error } = await service
      .from("projects")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single()

    console.log("📤 [PUT /api/projects/[id]] supabase result:", { data, error })

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "프로젝트를 찾을 수 없습니다." }, { status: 404 })
      }
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Map database fields to API response format
    const responseData = {
      id: data.id,
      projectName: data.name, // Map name from DB → projectName for UI
      name: data.name, // Keep for backward compatibility
      companyId: data.company_id,
      pmOwnerId: data.pm_owner_id,
      notes: data.notes,
      status: data.status,
      contractIds: data.contract_ids || [],
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }

    return NextResponse.json(responseData)
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) {
      console.error("[projects/[id] PUT] Authorization error:", error)
      return handled
    }

    if (error instanceof z.ZodError) {
      console.error("[projects/[id] PUT] Validation error:", error.errors)
      return NextResponse.json({
        error: "입력값을 확인해주세요.",
        details: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      }, { status: 400 })
    }

    console.error("[projects/[id] PUT] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

/**
 * @swagger
 * /api/projects/{id}:
 *   delete:
 *     summary: Delete a project
 *     description: Deletes a project by ID. Requires project management access.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: The project ID
 *     responses:
 *       200:
 *         description: Project deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - missing required permissions
 *       404:
 *         description: Project not found
 *       500:
 *         description: Internal server error
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireProjectManagementAccess()

    const { id } = await params
    console.log("📩 [DELETE /api/projects/[id]] received id:", id)

    const service = await getServiceSupabaseClient()

    // First check if project exists
    const { data: existingProject, error: checkError } = await service
      .from("projects")
      .select("id")
      .eq("id", id)
      .single()

    if (checkError) {
      console.log("📤 [DELETE /api/projects/[id]] check result:", { existingProject, checkError })
      if (checkError.code === "PGRST116") {
        return NextResponse.json({ error: "프로젝트를 찾을 수 없습니다." }, { status: 404 })
      }
      return NextResponse.json({ error: checkError.message }, { status: 400 })
    }

    // Delete the project
    const { data, error } = await service
      .from("projects")
      .delete()
      .eq("id", id)
      .select()
      .single()

    console.log("📤 [DELETE /api/projects/[id]] supabase result:", { data, error })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({
      message: "프로젝트가 삭제되었습니다.",
      id: id
    })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) {
      console.error("[projects/[id] DELETE] Authorization error:", error)
      return handled
    }

    console.error("[projects/[id] DELETE] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

