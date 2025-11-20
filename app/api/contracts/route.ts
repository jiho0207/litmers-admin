import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireProjectManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"
import { contractCreateSchema } from "@/lib/validators/contract"

function mapContractRow(row: any) {
  const project = row.projects ?? null
  const projectName = project?.project_name ?? project?.name ?? ""
  return {
    id: row.id,
    projectId: row.project_id ?? "",
    projectName,
    companyId: row.company_id,
    salesOwnerId: row.sales_owner_id,
    pmOwnerId: project?.pm_owner_id ?? undefined,
    contractType: row.contract_type,
    developmentType: row.development_type ?? undefined,
    amount: row.amount,
    contractAmount: row.amount,
    startDate: row.start_date ?? undefined,
    endDate: row.end_date ?? undefined,
    actualEndDate: row.actual_end_date ?? undefined,
    notes: row.notes ?? undefined,
    srsFileUrl: row.srs_file_url ?? undefined,
    quotationFileUrl: row.estimate_file_url ?? undefined,
    serviceContractFileUrl: row.service_contract_file_url ?? undefined,
    milestones: (row.milestones ?? []).map((m: any) => ({
      id: m.id,
      contractId: m.contract_id,
      kind: m.kind,
      dueDate: m.due_date ?? undefined,
      amount: m.amount,
      paid: m.paid,
      paidDate: m.paid_date ?? undefined,
      memo: m.memo ?? undefined,
    })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

/**
 * @swagger
 * /api/contracts:
 *   get:
 *     summary: Get list of contracts
 *     description: Retrieves a list of all contracts with their milestones. Requires project management access.
 *     tags:
 *       - Contracts
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of contracts retrieved successfully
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
    const projectId = searchParams.get("projectId")

    let query = service
      .from("contracts")
      .select(
        "*, milestones(*), projects:projects!contracts_project_id_fkey(id, project_name, name, pm_owner_id, company_id)",
      )
      .order("created_at", { ascending: false })

    if (projectId) {
      query = query.eq("project_id", projectId)
    }

    const { data, error } = await query

    if (error) {
      console.error("[contracts GET] Supabase error:", error)
      return NextResponse.json({ error: "계약 조회에 실패했습니다." }, { status: 500 })
    }

    return NextResponse.json((data ?? []).map(mapContractRow))
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    console.error("[contracts GET] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

/**
 * @swagger
 * /api/contracts:
 *   post:
 *     summary: Create a new contract
 *     description: Creates a new contract with optional milestones. Requires project management access.
 *     tags:
 *       - Contracts
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ContractCreatePayload'
 *     responses:
 *       201:
 *         description: Contract created successfully
 *       400:
 *         description: Invalid payload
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
    const validated = contractCreateSchema.parse(body)

    const service = await getServiceSupabaseClient()
    const now = new Date().toISOString()
    const contractId = crypto.randomUUID()

    const { data: projectRow, error: projectError } = await service
      .from("projects")
      .select("id, project_name, name, company_id")
      .eq("id", validated.projectId)
      .single()

    if (projectError || !projectRow) {
      return NextResponse.json({ error: "존재하지 않는 프로젝트입니다." }, { status: 400 })
    }

    if (projectRow.company_id && projectRow.company_id !== validated.companyId) {
      return NextResponse.json({ error: "프로젝트와 계약의 회사가 일치해야 합니다." }, { status: 400 })
    }

    // Create contract
    const contractData = {
      id: contractId,
      project_id: validated.projectId,
      company_id: validated.companyId,
      sales_owner_id: validated.salesOwnerId,
      contract_type: validated.contractType,
      development_type: validated.developmentType ?? null,
      amount: validated.contractAmount,
      start_date: validated.startDate || null,
      end_date: validated.endDate || null,
      actual_end_date: validated.actualEndDate || null,
      notes: validated.notes || null,
      srs_file_url: validated.srsFileUrl || null,
      estimate_file_url: validated.quotationFileUrl || null,
      service_contract_file_url: validated.serviceContractFileUrl || null,
      created_at: now,
      updated_at: now,
    }

    const { data: contract, error: contractError } = await service.from("contracts").insert(contractData).select().single()

    if (contractError) {
      console.error("[contracts POST] Supabase error:", contractError)
      return NextResponse.json({ error: "계약 생성에 실패했습니다." }, { status: 500 })
    }

    // Create milestones if provided
    if (validated.milestones && validated.milestones.length > 0) {
      const milestoneData = validated.milestones.map((milestone) => ({
        id: milestone.id || crypto.randomUUID(),
        contract_id: contractId,
        kind: milestone.kind as "선금" | "중도금" | "잔금",
        due_date: milestone.dueDate || new Date().toISOString().split("T")[0],
        amount: milestone.amount,
        paid: milestone.paid ?? false,
        paid_date: milestone.paidDate || null,
        memo: milestone.memo ?? null,
        created_at: now,
        updated_at: now,
      }))

      const { error: milestoneError } = await service.from("milestones").insert(milestoneData)

      if (milestoneError) {
        console.error("[contracts POST] Milestone creation error:", milestoneError)
        // Continue even if milestone creation fails - contract is already created
      }
    }

    // Update project's contract_ids array
    if (validated.projectId) {
      const { data: project } = await service.from("projects").select("contract_ids").eq("id", validated.projectId).single()
      if (project) {
        const contractIds = (project.contract_ids as string[]) ?? []
        if (!contractIds.includes(contractId)) {
          await service.from("projects").update({ contract_ids: [...contractIds, contractId] }).eq("id", validated.projectId)
        }
      }
    }

    // Fetch the created contract with milestones
    const { data: createdContract, error: fetchError } = await service
      .from("contracts")
      .select(
        "*, milestones(*), projects:projects!contracts_project_id_fkey(id, project_name, name, pm_owner_id, company_id)",
      )
      .eq("id", contractId)
      .single()

    if (fetchError) {
      console.error("[contracts POST] Fetch error:", fetchError)
      return NextResponse.json(mapContractRow(contract), { status: 201 })
    }

    return NextResponse.json(mapContractRow(createdContract), { status: 201 })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "입력값을 확인해주세요." }, { status: 400 })
    }

    console.error("[contracts POST] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

