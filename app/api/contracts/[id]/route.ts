import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireProjectManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"
import { contractUpdateSchema } from "@/lib/validators/contract"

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
 * /api/contracts/{id}:
 *   get:
 *     summary: Get a contract by ID
 *     description: Retrieves a single contract with its milestones. Requires project management access.
 *     tags:
 *       - Contracts
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Contract ID
 *     responses:
 *       200:
 *         description: Contract retrieved successfully
 *       404:
 *         description: Contract not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Internal server error
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireProjectManagementAccess()

    const { id } = await params
    const service = await getServiceSupabaseClient()

    const { data, error } = await service
      .from("contracts")
      .select(
        "*, milestones(*), projects:projects!contracts_project_id_fkey(id, project_name, name, pm_owner_id, company_id)",
      )
      .eq("id", id)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "계약을 찾을 수 없습니다." }, { status: 404 })
      }
      console.error("[contracts GET] Supabase error:", error)
      return NextResponse.json({ error: "계약 조회에 실패했습니다." }, { status: 500 })
    }

    return NextResponse.json(mapContractRow(data))
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    console.error("[contracts GET] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

/**
 * @swagger
 * /api/contracts/{id}:
 *   put:
 *     summary: Update a contract
 *     description: Updates a contract and optionally its milestones. Requires project management access.
 *     tags:
 *       - Contracts
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Contract ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ContractUpdatePayload'
 *     responses:
 *       200:
 *         description: Contract updated successfully
 *       400:
 *         description: Invalid payload
 *       404:
 *         description: Contract not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Internal server error
 */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireProjectManagementAccess()

    const { id } = await params
    const body = await request.json()
    const validated = contractUpdateSchema.parse(body)

    const service = await getServiceSupabaseClient()
    const now = new Date().toISOString()

    // Build contract update object
    const contractUpdate: Record<string, unknown> = {
      updated_at: now,
    }

    if (validated.projectId !== undefined) contractUpdate.project_id = validated.projectId
    if (validated.companyId !== undefined) contractUpdate.company_id = validated.companyId
    if (validated.salesOwnerId !== undefined) contractUpdate.sales_owner_id = validated.salesOwnerId
    if (validated.contractType !== undefined) contractUpdate.contract_type = validated.contractType
    if (validated.developmentType !== undefined) contractUpdate.development_type = validated.developmentType || null
    if (validated.contractAmount !== undefined) contractUpdate.amount = validated.contractAmount
    if (validated.startDate !== undefined) contractUpdate.start_date = validated.startDate || null
    if (validated.endDate !== undefined) contractUpdate.end_date = validated.endDate || null
    if (validated.actualEndDate !== undefined) contractUpdate.actual_end_date = validated.actualEndDate || null
    if (validated.notes !== undefined) contractUpdate.notes = validated.notes || null
    if (validated.srsFileUrl !== undefined) contractUpdate.srs_file_url = validated.srsFileUrl || null
    if (validated.quotationFileUrl !== undefined) contractUpdate.estimate_file_url = validated.quotationFileUrl || null
    if (validated.serviceContractFileUrl !== undefined)
      contractUpdate.service_contract_file_url = validated.serviceContractFileUrl || null

    // Update contract
    const { error: updateError } = await service.from("contracts").update(contractUpdate).eq("id", id)

    if (updateError) {
      console.error("[contracts PUT] Supabase error:", updateError)
      return NextResponse.json({ error: "계약 수정에 실패했습니다." }, { status: 500 })
    }

    // Update milestones if provided
    if (validated.milestones !== undefined) {
      // Delete existing milestones
      const { error: deleteError } = await service.from("milestones").delete().eq("contract_id", id)
      if (deleteError) {
        console.error("[contracts PUT] Milestone delete error:", deleteError)
      }

      // Insert new milestones if any
      if (validated.milestones.length > 0) {
        const milestoneData = validated.milestones.map((milestone) => ({
          id: milestone.id || crypto.randomUUID(),
          contract_id: id,
          kind: milestone.kind as "선금" | "중도금" | "잔금",
          due_date: milestone.dueDate || new Date().toISOString().split("T")[0], // Already in YYYY-MM-DD format
          amount: milestone.amount,
          paid: milestone.paid ?? false,
          paid_date: milestone.paidDate || null, // Already in YYYY-MM-DD format or null
          memo: milestone.memo ?? null,
          created_at: now,
          updated_at: now,
        }))

        const { error: milestoneError } = await service.from("milestones").insert(milestoneData)
        if (milestoneError) {
          console.error("[contracts PUT] Milestone insert error:", milestoneError)
        }
      }
    }

    // Update project's contract_ids array if projectId changed
    if (validated.projectId !== undefined) {
      const { data: currentContract } = await service.from("contracts").select("project_id").eq("id", id).single()
      const oldProjectId = currentContract?.project_id

      // Remove from old project's contract_ids
      if (oldProjectId && oldProjectId !== validated.projectId) {
        const { data: oldProject } = await service.from("projects").select("contract_ids").eq("id", oldProjectId).single()
        if (oldProject) {
          const oldContractIds = ((oldProject.contract_ids as string[]) ?? []).filter((contractId) => contractId !== id)
          await service.from("projects").update({ contract_ids: oldContractIds }).eq("id", oldProjectId)
        }
      }

      // Add to new project's contract_ids
      if (validated.projectId) {
        const { data: newProject } = await service.from("projects").select("contract_ids").eq("id", validated.projectId).single()
        if (newProject) {
          const newContractIds = (newProject.contract_ids as string[]) ?? []
          if (!newContractIds.includes(id)) {
            await service.from("projects").update({ contract_ids: [...newContractIds, id] }).eq("id", validated.projectId)
          }
        }
      }
    }

    // Fetch updated contract with milestones
    const { data: updatedContract, error: fetchError } = await service
      .from("contracts")
      .select(
        "*, milestones(*), projects:projects!contracts_project_id_fkey(id, project_name, name, pm_owner_id, company_id)",
      )
      .eq("id", id)
      .single()

    if (fetchError) {
      console.error("[contracts PUT] Fetch error:", fetchError)
      return NextResponse.json({ error: "업데이트된 계약을 조회할 수 없습니다." }, { status: 500 })
    }

    return NextResponse.json(mapContractRow(updatedContract))
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "입력값을 확인해주세요." }, { status: 400 })
    }

    console.error("[contracts PUT] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

/**
 * @swagger
 * /api/contracts/{id}:
 *   delete:
 *     summary: Delete a contract
 *     description: Deletes a contract and its associated milestones. Also removes the contract from the project's contract_ids array. Requires project management access.
 *     tags:
 *       - Contracts
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Contract ID
 *     responses:
 *       200:
 *         description: Contract deleted successfully
 *       404:
 *         description: Contract not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       500:
 *         description: Internal server error
 */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireProjectManagementAccess()

    const { id } = await params
    const service = await getServiceSupabaseClient()

    // Get contract to find project_id
    const { data: contract, error: fetchError } = await service.from("contracts").select("project_id").eq("id", id).single()

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        return NextResponse.json({ error: "계약을 찾을 수 없습니다." }, { status: 404 })
      }
      console.error("[contracts DELETE] Fetch error:", fetchError)
      return NextResponse.json({ error: "계약 조회에 실패했습니다." }, { status: 500 })
    }

    // Delete milestones first (they reference contract_id)
    const { error: milestoneError } = await service.from("milestones").delete().eq("contract_id", id)
    if (milestoneError) {
      console.error("[contracts DELETE] Milestone delete error:", milestoneError)
    }

    // Remove contract from project's contract_ids array
    if (contract?.project_id) {
      const { data: project } = await service.from("projects").select("contract_ids").eq("id", contract.project_id).single()
      if (project) {
        const contractIds = ((project.contract_ids as string[]) ?? []).filter((contractId) => contractId !== id)
        await service.from("projects").update({ contract_ids: contractIds }).eq("id", contract.project_id)
      }
    }

    // Delete contract
    const { error: deleteError } = await service.from("contracts").delete().eq("id", id)

    if (deleteError) {
      console.error("[contracts DELETE] Supabase error:", deleteError)
      return NextResponse.json({ error: "계약 삭제에 실패했습니다." }, { status: 500 })
    }

    return NextResponse.json({ message: "계약이 삭제되었습니다." })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    console.error("[contracts DELETE] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

