import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import { handleAuthorizationError, requireProjectManagementAccess } from "@/lib/auth/permissions"
import { getServiceSupabaseClient } from "@/lib/supabase/server"

const createMilestoneSchema = z.object({
  contractId: z.string().uuid("유효한 계약 ID가 필요합니다."),
  kind: z.enum(["선금", "중도금", "잔금"]),
  amount: z.number().min(0, "금액은 0 이상이어야 합니다."),
  dueDate: z.string().optional(), // Already in YYYY-MM-DD format from client
  paid: z.boolean().default(false),
  paidDate: z.string().optional(), // Already in YYYY-MM-DD format from client
  memo: z.string().trim().optional(),
})

export async function GET(request: NextRequest) {
  try {
    await requireProjectManagementAccess()
    
    const { searchParams } = new URL(request.url)
    const contractId = searchParams.get("contractId")

    if (!contractId) {
      return NextResponse.json({ error: "contractId 파라미터가 필요합니다." }, { status: 400 })
    }

    const service = await getServiceSupabaseClient()
    const { data, error } = await service
      .from("milestones")
      .select("*")
      .eq("contract_id", contractId)
      .order("due_date", { ascending: true })

    if (error) {
      console.error("[milestones GET] Supabase error:", error)
      return NextResponse.json({ error: "마일스톤 조회에 실패했습니다." }, { status: 500 })
    }

    return NextResponse.json(data ?? [])
  } catch (error) {
    console.error("[milestones GET] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireProjectManagementAccess()
    
    const body = await request.json()
    const validated = createMilestoneSchema.parse(body)

    const service = await getServiceSupabaseClient()
    const now = new Date().toISOString()
    
    // Get today's date in YYYY-MM-DD format (local timezone)
    const getTodayLocal = () => {
      const today = new Date()
      const year = today.getFullYear()
      const month = String(today.getMonth() + 1).padStart(2, "0")
      const day = String(today.getDate()).padStart(2, "0")
      return `${year}-${month}-${day}`
    }
    
    const milestoneData = {
      id: crypto.randomUUID(),
      contract_id: validated.contractId,
      kind: validated.kind as "선금" | "중도금" | "잔금",
      due_date: validated.dueDate || getTodayLocal(), // Already in YYYY-MM-DD format
      amount: validated.amount,
      paid: validated.paid ?? false,
      paid_date: validated.paidDate || null, // Already in YYYY-MM-DD format
      memo: validated.memo ?? null,
      created_at: now,
      updated_at: now,
    }

    const { data, error } = await service.from("milestones").insert(milestoneData).select().single()

    if (error) {
      console.error("[milestones POST] Supabase error:", error)
      return NextResponse.json({ error: "마일스톤 생성에 실패했습니다." }, { status: 500 })
    }

    // Update contract amount
    const { data: milestones } = await service.from("milestones").select("amount").eq("contract_id", validated.contractId)
    const totalAmount = (milestones ?? []).reduce((sum: number, m: any) => sum + m.amount, 0)
    await service.from("contracts").update({ amount: totalAmount }).eq("id", validated.contractId)

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    const handled = handleAuthorizationError(error)
    if (handled) return handled

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0]?.message ?? "입력값을 확인해주세요." }, { status: 400 })
    }

    console.error("[milestones POST] Unexpected error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}

