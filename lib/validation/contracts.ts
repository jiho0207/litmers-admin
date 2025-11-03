import { z } from 'zod';

const contractTypeEnum = z.enum(['구독제', '턴키', '유지보수', 'POC']);
const milestoneKindEnum = z.enum(['선금', '중도금', '잔금']);

const dateString = () =>
  z
    .string()
    .regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/u, 'YYYY-MM-DD 형식의 날짜여야 합니다.');

export const contractListQuerySchema = z.object({
  companyId: z.string().uuid('유효한 회사 ID가 아닙니다.').optional(),
  status: z.string().trim().min(1).optional(),
  salesOwnerId: z.string().uuid('유효한 영업 담당자 ID가 아닙니다.').optional(),
  pmOwnerId: z.string().uuid('유효한 PM ID가 아닙니다.').optional(),
  startDateFrom: dateString().optional(),
  endDateTo: dateString().optional(),
  search: z.string().trim().min(1).max(120).optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export const contractCreateSchema = z.object({
  companyId: z.string().uuid('유효한 회사 ID가 아닙니다.'),
  salesOwnerId: z.string().uuid('유효한 영업 담당자 ID가 아닙니다.'),
  pmOwnerId: z.string().uuid('유효한 PM ID가 아닙니다.').nullable().optional(),
  projectName: z.string().trim().min(1, '프로젝트명은 필수입니다.').max(200),
  category: z.string().trim().max(120).nullable().optional(),
  contractType: contractTypeEnum,
  projectTypes: z.array(z.string().trim().min(1)).optional().default([]),
  devModes: z.array(z.string().trim().min(1)).optional().default([]),
  amount: z.number().nonnegative(),
  depositDate: dateString().nullable().optional(),
  startDate: dateString().nullable().optional(),
  expectedEndDate: dateString().nullable().optional(),
  actualEndDate: dateString().nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  status: z.string().trim().max(120).nullable().optional(),
});

export const contractUpdateSchema = contractCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: '수정할 필드를 하나 이상 포함해야 합니다.',
  }
);

export const contractIdParamSchema = z.object({
  contractId: z.string().uuid('유효한 계약 ID가 아닙니다.'),
});

export const milestoneIdParamSchema = z.object({
  milestoneId: z.string().uuid('유효한 마일스톤 ID가 아닙니다.'),
});

export const milestoneCreateSchema = z.object({
  kind: milestoneKindEnum,
  dueDate: dateString(),
  amount: z.number().nonnegative(),
  paid: z.boolean().optional(),
  paidDate: dateString().nullable().optional(),
  memo: z.string().trim().max(1000).nullable().optional(),
});

export const milestoneUpdateSchema = milestoneCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: '수정할 필드를 하나 이상 포함해야 합니다.',
  }
);

