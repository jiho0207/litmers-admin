import { z } from "zod"

import type { ContractCategory, ProjectStatus } from "@/lib/types"

const PROJECT_STATUSES: ProjectStatus[] = ["계획", "진행", "완료", "보류"]
const CONTRACT_TYPES: ContractCategory[] = ["구독제", "턴키", "유지보수", "POC"]

export const milestoneInputSchema = z.object({
  id: z.string().optional(),
  kind: z.enum(["선금", "중도금", "잔금"]),
  amount: z.number().min(0, "금액은 0 이상이어야 합니다."),
  dueDate: z.preprocess((value) => (value ? new Date(value as string) : undefined), z.date()),
  paid: z.boolean().default(false),
  paidDate: z
    .preprocess((value) => (value ? new Date(value as string) : undefined), z.date().optional())
    .optional(),
  memo: z.string().trim().optional(),
})

export const workItemInputSchema = z.object({
  id: z.string().optional(),
  assigneeId: z.string().min(1, "담당자를 선택해주세요."),
  role: z.string().min(1, "역할을 입력해주세요."),
  title: z.string().min(1, "작업명을 입력해주세요."),
  memo: z.string().trim().optional(),
  start: z.preprocess((value) => (value ? new Date(value as string) : undefined), z.date()),
  end: z.preprocess((value) => (value ? new Date(value as string) : undefined), z.date()),
  workloadPct: z.number().min(0).max(100),
  estimatedWorkAmount: z.number().optional(),
  estimatedWorkHours: z.number().optional(),
  estimatedCost: z.number().optional(),
  status: z.enum(["예정됨", "진행중", "완료됨", "지연됨"]).default("예정됨"),
  actuals: z
    .array(
      z.object({
        date: z.string(),
        hours: z.number().min(0),
      }),
    )
    .optional(),
})

export const projectPayloadSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "프로젝트명을 입력해주세요."),
  status: z.enum(PROJECT_STATUSES).default("계획"),
  companyId: z.string().min(1, "회사를 선택해주세요."),
  salesOwnerId: z.string().min(1, "세일즈 담당자를 선택해주세요."),
  pmOwnerId: z.string().min(1, "PM 담당자를 선택해주세요."),
  contractType: z.enum(CONTRACT_TYPES),
  projectTypes: z.array(z.string()).default([]),
  devModes: z.array(z.string()).default([]),
  amount: z.number().nonnegative().optional(),
  depositDate: z.preprocess((value) => (value ? new Date(value as string) : undefined), z.date().optional()),
  startDate: z.preprocess((value) => (value ? new Date(value as string) : undefined), z.date().optional()),
  expectedEndDate: z.preprocess((value) => (value ? new Date(value as string) : undefined), z.date().optional()),
  actualEndDate: z.preprocess((value) => (value ? new Date(value as string) : undefined), z.date().optional()),
  notes: z.string().trim().optional(),
  milestones: z.array(milestoneInputSchema).default([]),
  workItems: z.array(workItemInputSchema).default([]),
})

export type ProjectPayload = z.infer<typeof projectPayloadSchema>
