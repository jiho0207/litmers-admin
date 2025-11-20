import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireProjectManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

const createProjectSchema = z.object({
  projectName: z.string().min(1, "프로젝트명은 필수입니다."), // UI uses projectName
  companyId: z.string().uuid("유효하지 않은 회사 ID입니다."),
  pmOwnerId: z.preprocess(
    (val) => (val === "" || val === undefined ? undefined : val),
    z.string().uuid().optional()
  ),
  notes: z.string().optional(),
})

/**
 * @swagger
 * /api/projects:
 *   get:
 *     summary: Get list of projects with optional search
 *     description: Retrieves a list of all projects with optional search filtering. Requires project management access.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search query to filter projects by name
 *     responses:
 *       200:
 *         description: List of projects retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - missing required permissions
 *       500:
 *         description: Internal server error
 */
export async function GET(request: NextRequest) {
  try {
    await requireProjectManagementAccess()

    const service = await getServiceSupabaseClient()
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")

    let query = service.from("projects").select("id, name").order("name", { ascending: true })

    // Filter by search query if provided (database-level filtering)
    if (search) {
      query = query.ilike("name", `%${search}%`)
    }

    const { data, error } = await query

    if (error) {
      console.error("[projects GET] Supabase error:", error)
      return NextResponse.json({ error: "프로젝트 조회에 실패했습니다." }, { status: 500 })
    }

    // Map to API response format (only id and name for combobox)
    const mapped = (data ?? []).map((project: any) => ({
      id: project.id,
      name: project.name,
    }))

    return NextResponse.json(mapped)
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    console.error("[projects GET] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

/**
 * @swagger
 * /api/projects:
 *   post:
 *     summary: Create a new project
 *     description: Creates a new project with the provided details. Requires project management access.
 *     tags:
 *       - Projects
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - projectName
 *               - companyId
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
 *                 description: The ID of the PM assigned to this project (optional)
 *               notes:
 *                 type: string
 *                 description: Additional notes for the project (optional)
 *     responses:
 *       201:
 *         description: Project created successfully
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - missing required permissions
 *       500:
 *         description: Internal server error
 */
export async function POST(request: NextRequest) {
  try {
    await requireProjectManagementAccess()

    const body = await request.json()
    console.log("📌 API received project creation request:", body)

    const validated = createProjectSchema.parse(body)
    console.log("📌 Validation passed, creating project with:", validated)

    const service = await getServiceSupabaseClient()

    // Create project in database (map projectName from UI to name in DB)
    const projectData = {
      id: crypto.randomUUID(),
      name: validated.projectName, // Map projectName → name for DB
      company_id: validated.companyId,
      pm_owner_id: validated.pmOwnerId || null,
      notes: validated.notes || null,
      status: "계획" as const,
      contract_ids: [] as string[],
    }

    console.log("📌 Final payload:", projectData)

    const { data: createdProject, error } = await service
      .from("projects")
      .insert(projectData)
      .select("*")
      .single()

    if (error) {
      console.error("[projects POST] Supabase error:", error)
      return NextResponse.json({ 
        error: "프로젝트 생성에 실패했습니다.",
        details: error.message 
      }, { status: 500 })
    }

    console.log("📌 Project created successfully:", createdProject)

    const responseData = {
      id: createdProject.id,
      projectName: createdProject.name, // Map name from DB → projectName for UI
      name: createdProject.name, // Keep for backward compatibility
      companyId: createdProject.company_id,
      pmOwnerId: createdProject.pm_owner_id,
      notes: createdProject.notes,
      status: createdProject.status,
      contractIds: createdProject.contract_ids || [],
      createdAt: createdProject.created_at,
      updatedAt: createdProject.updated_at,
    }
    console.log("📌 API returning success response:", responseData)

    // Return the created project data
    return NextResponse.json(responseData, { status: 201 })

  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) {
      console.error("[projects POST] Authorization error:", error)
      return handled
    }

    if (error instanceof z.ZodError) {
      console.error("[projects POST] Validation error:", error.errors)
      return NextResponse.json({
        error: "입력값을 확인해주세요.",
        details: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }))
      }, { status: 400 })
    }

    // Handle Supabase errors
    if (error && typeof error === 'object' && 'code' in error) {
      console.error("[projects POST] Supabase error:", error)
      return NextResponse.json({
        error: "데이터베이스 오류가 발생했습니다.",
        code: error.code
      }, { status: 500 })
    }

    console.error("[projects POST] Unexpected error:", error)
    return NextResponse.json({
      error: "서버 내부 오류가 발생했습니다.",
      message: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.message : String(error)) : undefined
    }, { status: 500 })
  }
}

