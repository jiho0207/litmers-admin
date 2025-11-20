import { NextResponse, type NextRequest } from "next/server"

import { handleAuthorizationError, requireProjectManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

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

