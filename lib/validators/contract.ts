import { z } from "zod"

import type { ContractCategory } from "@/lib/types"

const CONTRACT_TYPES: ContractCategory[] = ["구독제", "턴키", "유지보수", "POC", "정부지원사업", "기타"]

// Milestone schema for API (accepts string dates)
const milestoneApiSchema = z.object({
  id: z.string().optional(),
  contractId: z.string().optional(),
  kind: z.enum(["선금", "중도금", "잔금"]),
  amount: z.number().min(0, "금액은 0 이상이어야 합니다."),
  dueDate: z.string().optional(), // YYYY-MM-DD format for API
  paid: z.boolean().default(false),
  paidDate: z.string().optional(), // YYYY-MM-DD format for API
  memo: z.string().trim().optional(),
})

export const contractCreateSchema = z.object({
  projectId: z.string().uuid("유효한 프로젝트 ID가 필요합니다."),
  companyId: z.string().uuid("유효한 회사 ID가 필요합니다."),
  salesOwnerId: z.string().uuid("유효한 세일즈 담당자 ID가 필요합니다."),
  contractType: z.enum(CONTRACT_TYPES),
  developmentType: z.string().optional(),
  contractAmount: z.number().min(0, "계약 금액은 0 이상이어야 합니다."),
  startDate: z.string().optional(), // YYYY-MM-DD format
  endDate: z.string().optional(), // YYYY-MM-DD format
  actualEndDate: z.string().optional(), // YYYY-MM-DD format
  notes: z.string().trim().optional(),
  srsFileUrl: z.string().url().optional().or(z.literal("")),
  quotationFileUrl: z.string().url().optional().or(z.literal("")),
  serviceContractFileUrl: z.string().url().optional().or(z.literal("")),
  milestones: z.array(milestoneApiSchema).default([]),
})

export const contractUpdateSchema = contractCreateSchema.partial()

export type ContractCreatePayload = z.infer<typeof contractCreateSchema>
export type ContractUpdatePayload = z.infer<typeof contractUpdateSchema>

