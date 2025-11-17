import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireProjectManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

const updateMilestoneSchema = z.object({
  kind: z.enum(["선금", "중도금", "잔금"]).optional(),
  amount: z.number().min(0, "금액은 0 이상이어야 합니다.").optional(),
  dueDate: z.string().optional().transform((val) => (val ? new Date(val) : undefined)),
  paid: z.boolean().optional(),
  paidDate: z.string().optional().transform((val) => (val ? new Date(val) : undefined)),
  memo: z.string().trim().optional(),
})

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireProjectManagementAccess()
    
    const { id: milestoneId } = await params
    const body = await request.json()
    const validated = updateMilestoneSchema.parse(body)

    const service = await getServiceSupabaseClient()
    
    // First get the milestone to find contract_id
    const { data: existing, error: fetchError } = await service
      .from("milestones")
      .select("contract_id")
      .eq("id", milestoneId)
      .single()

    if (fetchError) {
      console.error("[milestones PUT] Fetch error:", fetchError)
      return NextResponse.json({ error: "마일스톤을 찾을 수 없습니다." }, { status: 404 })
    }

    const updateData: Record<string, any> = {}
    if (validated.kind !== undefined) updateData.kind = validated.kind as "선금" | "중도금" | "잔금"
    if (validated.dueDate !== undefined) updateData.due_date = validated.dueDate.toISOString().split("T")[0]
    if (validated.amount !== undefined) updateData.amount = validated.amount
    if (validated.paid !== undefined) updateData.paid = validated.paid
    if (validated.paidDate !== undefined) updateData.paid_date = validated.paidDate ? validated.paidDate.toISOString().split("T")[0] : null
    if (validated.memo !== undefined) updateData.memo = validated.memo ?? null
    updateData.updated_at = new Date().toISOString()

    const { data, error } = await service
      .from("milestones")
      .update(updateData)
      .eq("id", milestoneId)
      .select()
      .single()

    if (error) {
      console.error("[milestones PUT] Supabase error:", error)
      return NextResponse.json({ error: "마일스톤 수정에 실패했습니다." }, { status: 500 })
    }

    // Update contract amount
    if (existing?.contract_id) {
      const { data: milestones } = await service
        .from("milestones")
        .select("amount")
        .eq("contract_id", existing.contract_id)
      const totalAmount = (milestones ?? []).reduce((sum: number, m: any) => sum + m.amount, 0)
      await service.from("contracts").update({ amount: totalAmount }).eq("id", existing.contract_id)
    }

    return NextResponse.json(data)
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "입력값을 확인해주세요." }, { status: 400 })
    }

    console.error("[milestones PUT] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireProjectManagementAccess()
    
    const { id: milestoneId } = await params

    const service = await getServiceSupabaseClient()
    
    // First get the milestone to find contract_id
    const { data: existing, error: fetchError } = await service
      .from("milestones")
      .select("contract_id")
      .eq("id", milestoneId)
      .single()

    if (fetchError) {
      console.error("[milestones DELETE] Fetch error:", fetchError)
      return NextResponse.json({ error: "마일스톤을 찾을 수 없습니다." }, { status: 404 })
    }

    const { error } = await service.from("milestones").delete().eq("id", milestoneId)

    if (error) {
      console.error("[milestones DELETE] Supabase error:", error)
      return NextResponse.json({ error: "마일스톤 삭제에 실패했습니다." }, { status: 500 })
    }

    // Update contract amount
    if (existing?.contract_id) {
      const { data: milestones } = await service
        .from("milestones")
        .select("amount")
        .eq("contract_id", existing.contract_id)
      const totalAmount = (milestones ?? []).reduce((sum: number, m: any) => sum + m.amount, 0)
      await service.from("contracts").update({ amount: totalAmount }).eq("id", existing.contract_id)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    console.error("[milestones DELETE] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

